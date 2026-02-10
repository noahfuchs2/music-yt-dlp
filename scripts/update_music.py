import os
import json
import dropbox
import yt_dlp
import traceback
from dropbox.exceptions import ApiError
from dropbox.files import WriteMode
from dotenv import load_dotenv
from yt_dlp.networking.impersonate import ImpersonateTarget
import socket

# --- 1. HARTER IPV4 PATCH (Füg das direkt nach den Imports ein) ---
# Das zwingt Python dazu, IPv6 komplett zu ignorieren. 
# Viel effektiver als die yt-dlp Option.
orig_getaddrinfo = socket.getaddrinfo
def getaddrinfo_ipv4_only(*args, **kwargs):
    responses = orig_getaddrinfo(*args, **kwargs)
    return [r for r in responses if r[0] == socket.AF_INET]
socket.getaddrinfo = getaddrinfo_ipv4_only

# --- KONFIGURATION ---
load_dotenv()
DROPBOX_ACCESS_TOKEN = os.getenv('DROPBOX_TOKEN')
DROPBOX_FOLDER = '/songs'
JSON_FILENAME = 'songs.json'
PLAYLIST_URL = 'https://www.youtube.com/playlist?list=PL-NnupiIS8pXTukHRZlw9c_m6ARcBS3h6'
TEMP_DIR = 'temp_downloads'

# --- HELPER FUNKTIONEN ---

def connect_to_dropbox():
    """Verbindet mit der Dropbox API."""
    if not DROPBOX_ACCESS_TOKEN:
        print("Fehler: Kein DROPBOX_TOKEN in der .env Datei gefunden!")
        exit()
    try:
        dbx = dropbox.Dropbox(DROPBOX_ACCESS_TOKEN)
        print(f"Verbunden mit Dropbox als: {dbx.users_get_current_account().name.display_name}")
        return dbx
    except Exception as e:
        print(f"Fehler bei der Verbindung zu Dropbox: {e}")
        exit()

def get_existing_files(dbx):
    """Holt eine Liste aller Dateinamen im Dropbox 'songs/' Ordner."""
    print("Prüfe vorhandene Dateien in Dropbox...")
    existing_files = []
    try:
        result = dbx.files_list_folder(DROPBOX_FOLDER)
        while True:
            for entry in result.entries:
                existing_files.append(entry.name)
            if not result.has_more: break
            result = dbx.files_list_folder_continue(result.cursor)
    except ApiError as e:
        if e.error.is_path() and e.error.get_path().is_not_found():
            print("Ordner existiert noch nicht.")
        else:
            print(f"Fehler beim Lesen des Dropbox Ordners: {e}")
    return existing_files

def get_shared_link(dbx, file_path):
    """Erstellt oder holt einen geteilten Link für eine Datei."""
    try:
        shared_link_metadata = dbx.sharing_create_shared_link_with_settings(file_path)
        return shared_link_metadata.url
    except ApiError as e:
        if e.error.is_shared_link_already_exists():
            links = dbx.sharing_list_shared_links(path=file_path, direct_only=True).links
            if links: return links[0].url
        return None

def download_video_data(video_url, output_path):
    """Lädt Audio und Thumbnail herunter (mit Error Logging)."""
    print(f"   > Starte yt-dlp für: {video_url}")
    
    # Pfad zur cookie datei relativ zum Skript
    cookie_path = os.path.join(os.path.dirname(__file__), 'cookies.txt')
    
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': f'{output_path}/%(title)s [%(id)s].%(ext)s',
        
        # --- STRATEGIEWECHSEL ---
        # 1. Wir nutzen den Android Client (oft weniger streng)
        'extractor_args': {
            'youtube': {
                'player_client': ['android', 'web'], # Versuche Android zuerst, dann Web
                'player_skip': ['webpage', 'configs', 'js'], # Beschleunigen & weniger Fingerprinting
            }
        },
        
        # 2. Cookies nutzen (Pfad muss stimmen!)
        'cookiefile': cookie_path,
        
        # 3. Impersonate lassen wir diesmal WEG (kann mit Cookies kollidieren)
        # 'impersonate': ImpersonateTarget(client='chrome'), <-- AUSKOMMENTIERT
        
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
        'writethumbnail': True,
        'quiet': False,
        'verbose': True,
        'no_warnings': False
    }


    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(video_url, download=True)
        base_filename = ydl.prepare_filename(info)
        audio_filename = os.path.splitext(base_filename)[0] + ".mp3"
        base_no_ext = os.path.splitext(base_filename)[0]
        
        thumb_filename = None
        for ext in ['.jpg', '.webp', '.png']:
            if os.path.exists(base_no_ext + ext):
                thumb_filename = base_no_ext + ext
                break
        
        return {
            'title': info['title'],
            'id': info['id'],
            'audio_local': audio_filename,
            'thumb_local': thumb_filename
        }

def find_existing_in_dropbox(video_id, existing_filenames):
    """Prüft, ob Audio und Thumbnail schon in der Dropbox Liste sind."""
    found_audio = None
    found_thumb = None
    
    for fname in existing_filenames:
        if video_id in fname and fname.endswith('.mp3'):
            found_audio = fname
            base = os.path.splitext(fname)[0]
            for ext in ['.jpg', '.webp', '.png']:
                if (base + ext) in existing_filenames:
                    found_thumb = base + ext
                    break
            break
            
    return found_audio, found_thumb

def process_single_song(entry, dbx, existing_filenames):
    """Verarbeitet einen einzelnen Song (Check -> Download -> Upload -> Link)."""
    video_id = entry['id']
    video_title = entry['title']
    
    # 1. Check: Schon da?
    audio_fname, thumb_fname = find_existing_in_dropbox(video_id, existing_filenames)
    
    audio_db_path = None
    thumb_db_path = None

    if audio_fname and thumb_fname:
        print(f"[SKIP] Bereits vorhanden: {video_title}")
        audio_db_path = f"{DROPBOX_FOLDER}/{audio_fname}"
        thumb_db_path = f"{DROPBOX_FOLDER}/{thumb_fname}"
    else:
        print(f"[NEU]  Lade herunter: {video_title}")
        try:
            data = download_video_data(entry['url'], TEMP_DIR)
            
            # Upload Audio
            audio_db_path = f"{DROPBOX_FOLDER}/{os.path.basename(data['audio_local'])}"
            with open(data['audio_local'], "rb") as f:
                dbx.files_upload(f.read(), audio_db_path, mode=WriteMode('overwrite'))
            
            # Upload Thumbnail
            if data['thumb_local']:
                thumb_db_path = f"{DROPBOX_FOLDER}/{os.path.basename(data['thumb_local'])}"
                with open(data['thumb_local'], "rb") as f:
                    dbx.files_upload(f.read(), thumb_db_path, mode=WriteMode('overwrite'))
            
            # Cleanup local
            if os.path.exists(data['audio_local']): os.remove(data['audio_local'])
            if data['thumb_local'] and os.path.exists(data['thumb_local']): os.remove(data['thumb_local'])
                
        except Exception as e:
            print("\n!!! FEHLER !!!")
            print(f"Video: {video_title}")
            print(f"Fehlermeldung: {str(e)}")
            traceback.print_exc()
            print("!!! ENDE FEHLER !!!\n")
            return None # Fehler signalisieren

    # Wenn wir Pfade haben (egal ob neu oder existierend), Links holen
    if audio_db_path:
        audio_link = get_shared_link(dbx, audio_db_path)
        thumb_link = get_shared_link(dbx, thumb_db_path) if thumb_db_path else ""
        
        return {
            "title": video_title,
            "songUrl": audio_link,
            "thumbnailUrl": thumb_link
        }
    return None

def save_json_locally_and_remote(data, dbx):
    """Speichert das Ergebnis-JSON in Dropbox und lokal."""
    print(f"Speichere {len(data)} Songs...")
    json_str = json.dumps(data, indent=2)
    json_bytes = json_str.encode('utf-8')
    
    # Dropbox
    dbx.files_upload(json_bytes, f"{DROPBOX_FOLDER}/{JSON_FILENAME}", mode=WriteMode('overwrite'))
    
    # Lokal
    local_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'songs.json')
    os.makedirs(os.path.dirname(local_path), exist_ok=True)
    with open(local_path, 'w', encoding='utf-8') as f:
        f.write(json_str)
        
    print(f"Fertig! Lokal gespeichert unter: {local_path}")

# --- MAIN ---

def main():
    if not os.path.exists(TEMP_DIR): os.makedirs(TEMP_DIR)

    dbx = connect_to_dropbox()
    existing_files = get_existing_files(dbx)
    
    print(f"Analysiere Playlist: {PLAYLIST_URL}")
    ydl_opts_list = {'extract_flat': True, 'quiet': True}
    
    with yt_dlp.YoutubeDL(ydl_opts_list) as ydl:
        playlist_info = ydl.extract_info(PLAYLIST_URL, download=False)

    final_json_data = []

    if 'entries' in playlist_info:
        for entry in playlist_info['entries']:
            result = process_single_song(entry, dbx, existing_files)
            if result:
                final_json_data.append(result)

    save_json_locally_and_remote(final_json_data, dbx)

    # Cleanup Temp Dir
    if os.path.exists(TEMP_DIR):
        try: os.rmdir(TEMP_DIR)
        except: pass

if __name__ == "__main__":
    main()
