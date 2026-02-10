import os
import json
import dropbox
import yt_dlp
from dropbox.exceptions import ApiError
from dropbox.files import WriteMode
from dotenv import load_dotenv

# Lädt Variablen aus .env (sucht automatisch im Root)
load_dotenv()

DROPBOX_ACCESS_TOKEN = os.getenv('DROPBOX_TOKEN')

if not DROPBOX_ACCESS_TOKEN:
    print("Fehler: Kein DROPBOX_TOKEN in der .env Datei gefunden!")
    exit()

# Pfad in der Dropbox (muss existieren oder wird erstellt)
DROPBOX_FOLDER = '/songs'
JSON_FILENAME = 'songs.json'

# Die YouTube Playlist URL
PLAYLIST_URL = 'https://www.youtube.com/playlist?list=PL-NnupiIS8pXTukHRZlw9c_m6ARcBS3h6'

# Temporärer Ordner für Downloads
TEMP_DIR = 'temp_downloads'

def connect_to_dropbox():
    """Verbindet mit der Dropbox API."""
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
        # Versuche Dateien aufzulisten
        result = dbx.files_list_folder(DROPBOX_FOLDER)
        while True:
            for entry in result.entries:
                existing_files.append(entry.name)
            
            # Pagination (falls mehr Dateien als in einem Rutsch geladen werden können)
            if not result.has_more:
                break
            result = dbx.files_list_folder_continue(result.cursor)
    except ApiError as e:
        # Falls der Ordner noch nicht existiert, ist das okay
        if e.error.is_path() and e.error.get_path().is_not_found():
            print("Ordner existiert noch nicht, wird beim Upload erstellt.")
        else:
            print(f"Fehler beim Lesen des Dropbox Ordners: {e}")
    
    return existing_files

def get_shared_link(dbx, file_path):
    """
    Erstellt oder holt einen geteilten Link für eine Datei.
    Format: https://www.dropbox.com/s/xxxx/file?dl=0
    """
    try:
        # Versuche einen Link zu erstellen
        shared_link_metadata = dbx.sharing_create_shared_link_with_settings(file_path)
        return shared_link_metadata.url
    except ApiError as e:
        # Wenn Link schon existiert, holen wir den bestehenden
        if e.error.is_shared_link_already_exists():
            links = dbx.sharing_list_shared_links(path=file_path, direct_only=True).links
            if links:
                return links[0].url
        print(f"Konnte keinen Link generieren für {file_path}: {e}")
        return None

def download_video_data(video_url, output_path):
    """Lädt Audio und Thumbnail herunter."""
    
    # Optionen für yt-dlp (MIT FIX FÜR 403 ERROR)
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': f'{output_path}/%(title)s [%(id)s].%(ext)s',
        
        # --- FIX START: Umgehung der YouTube-Blockade ---
        # 1. Wir tarnen uns als Chrome Browser (benötigt pip install curl_cffi)
        'impersonate': 'chrome', 
        
        # 2. Erzwinge IPv4 (hilft oft gegen IP-Blockaden)
        'source_address': '0.0.0.0', 
        # --- FIX ENDE ---

        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
        'writethumbnail': True,
        'quiet': True,
        'no_warnings': True
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(video_url, download=True)
        
        # Rückgabe der Dateinamen (Audio und Bild)
        base_filename = ydl.prepare_filename(info)
        # yt-dlp ändert die Endung nach Konvertierung
        audio_filename = os.path.splitext(base_filename)[0] + ".mp3"
        
        # Thumbnail finden (kann jpg, webp oder png sein)
        # yt-dlp speichert Thumbnails oft als .webp oder .jpg
        # Wir suchen die Datei, die erstellt wurde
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
            'thumb_local': thumb_filename,
            'filename_base': os.path.basename(os.path.splitext(base_filename)[0])
        }

def main():
    if not os.path.exists(TEMP_DIR):
        os.makedirs(TEMP_DIR)

    dbx = connect_to_dropbox()
    existing_filenames = get_existing_files(dbx)
    
    # Playlist Infos holen (ohne Download erst mal)
    print(f"Analysiere Playlist: {PLAYLIST_URL}")
    ydl_opts_list = {
        'extract_flat': True, 
        'quiet': True
    }
    
    with yt_dlp.YoutubeDL(ydl_opts_list) as ydl:
        playlist_info = ydl.extract_info(PLAYLIST_URL, download=False)

    final_json_data = []

    if 'entries' in playlist_info:
        for entry in playlist_info['entries']:
            video_id = entry['id']
            video_title = entry['title']
            
            # Wir bauen den erwarteten Dateinamen, um zu prüfen, ob er schon da ist
            # Hinweis: Wir suchen einfach, ob die ID im Dateinamen auf der Dropbox existiert
            # Das ist sicherer als Titelvergleich wegen Sonderzeichen.
            
            is_downloaded = False
            found_audio_name = None
            found_thumb_name = None
            
            # Einfacher Check: Ist die ID in irgendeinem Dateinamen im Dropbox Ordner?
            for fname in existing_filenames:
                if video_id in fname and fname.endswith('.mp3'):
                    found_audio_name = fname
                    # Wir raten den Thumbnail Namen (meist gleich, nur Endung anders)
                    base = os.path.splitext(fname)[0]
                    for ext in ['.jpg', '.webp', '.png']:
                        if (base + ext) in existing_filenames:
                            found_thumb_name = base + ext
                            break
            
            if found_audio_name and found_thumb_name:
                print(f"Bereits vorhanden: {video_title}")
                # Datei ist schon in Dropbox, wir brauchen nur die Links für das JSON
                audio_db_path = f"{DROPBOX_FOLDER}/{found_audio_name}"
                thumb_db_path = f"{DROPBOX_FOLDER}/{found_thumb_name}"
                
            else:
                print(f"NEU - Lade herunter: {video_title}")
                # Downloaden
                try:
                    data = download_video_data(entry['url'], TEMP_DIR)
                    
                    # Upload Audio
                    audio_db_path = f"{DROPBOX_FOLDER}/{os.path.basename(data['audio_local'])}"
                    with open(data['audio_local'], "rb") as f:
                        dbx.files_upload(f.read(), audio_db_path, mode=WriteMode('overwrite'))
                    
                    # Upload Thumbnail
                    thumb_db_path = None
                    if data['thumb_local']:
                        thumb_db_path = f"{DROPBOX_FOLDER}/{os.path.basename(data['thumb_local'])}"
                        with open(data['thumb_local'], "rb") as f:
                            dbx.files_upload(f.read(), thumb_db_path, mode=WriteMode('overwrite'))
                    
                    # Clean up local
                    os.remove(data['audio_local'])
                    if data['thumb_local']:
                        os.remove(data['thumb_local'])
                        
                except Exception as e:
                    print(f"Fehler beim Verarbeiten von {video_title}: {e}")
                    continue

            # Links generieren für das JSON
            audio_link = get_shared_link(dbx, audio_db_path)
            thumb_link = get_shared_link(dbx, thumb_db_path) if thumb_db_path else ""
            
            # Zum JSON Objekt hinzufügen
            song_entry = {
                "title": video_title,
                "songUrl": audio_link,
                "thumbnailUrl": thumb_link
            }
            final_json_data.append(song_entry)

    # JSON erstellen und hochladen
    print("Erstelle und uploade JSON...")
    json_str = json.dumps(final_json_data, indent=2)
    json_bytes = json_str.encode('utf-8')
    
    dbx.files_upload(
        json_bytes, 
        f"{DROPBOX_FOLDER}/{JSON_FILENAME}", 
        mode=WriteMode('overwrite')
    )
    print("Dropbox Update erfolgreich.")

    # --- NEU: AUCH LOKAL FÜR DIE APP SPEICHERN ---
    # Wir gehen einen Ordner hoch (..) und dann nach src/data
    local_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'songs.json')
    
    # Sicherstellen, dass der Ordner existiert
    os.makedirs(os.path.dirname(local_path), exist_ok=True)
    
    with open(local_path, 'w', encoding='utf-8') as f:
        json.dump(final_json_data, f, indent=2)
        
    print(f"Lokal gespeichert unter: {local_path}")
    print("Starte jetzt die Vite App neu (oder warte auf HMR), um die neuen Songs zu sehen!")

    print("Fertig! songs.json wurde aktualisiert.")

    # Aufräumen
    if os.path.exists(TEMP_DIR):
        try:
            os.rmdir(TEMP_DIR)
        except:
            pass # Ordner evtl nicht leer oder schon weg

if __name__ == "__main__":
    main()
