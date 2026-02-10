import os
import json
import dropbox
import yt_dlp
from dropbox.exceptions import ApiError
from dropbox.files import WriteMode
from dotenv import load_dotenv

load_dotenv()

DROPBOX_ACCESS_TOKEN = os.getenv('DROPBOX_TOKEN')
if not DROPBOX_ACCESS_TOKEN:
    print("Fehler: Kein DROPBOX_TOKEN in der .env Datei gefunden!")
    exit()

DROPBOX_FOLDER = '/songs'
JSON_FILENAME = 'songs.json'
PLAYLIST_URL = 'https://www.youtube.com/playlist?list=PL-NnupiIS8pXTukHRZlw9c_m6ARcBS3h6'
TEMP_DIR = 'temp_downloads'

def connect_to_dropbox():
    try:
        dbx = dropbox.Dropbox(DROPBOX_ACCESS_TOKEN)
        print(f"Verbunden mit Dropbox als: {dbx.users_get_current_account().name.display_name}")
        return dbx
    except Exception as e:
        print(f"Fehler bei der Verbindung zu Dropbox: {e}")
        exit()

def get_existing_files(dbx):
    print("Prüfe vorhandene Dateien in Dropbox...")
    existing_files = []
    try:
        result = dbx.files_list_folder(DROPBOX_FOLDER)
        while True:
            for entry in result.entries:
                existing_files.append(entry.name)
            if not result.has_more:
                break
            result = dbx.files_list_folder_continue(result.cursor)
    except ApiError as e:
        if e.error.is_path() and e.error.get_path().is_not_found():
            print("Ordner existiert noch nicht, wird beim Upload erstellt.")
        else:
            print(f"Fehler beim Lesen des Dropbox Ordners: {e}")
    return existing_files

def get_shared_link(dbx, file_path):
    try:
        shared_link_metadata = dbx.sharing_create_shared_link_with_settings(file_path)
        return shared_link_metadata.url
    except ApiError as e:
        if e.error.is_shared_link_already_exists():
            links = dbx.sharing_list_shared_links(path=file_path, direct_only=True).links
            if links:
                return links[0].url
        print(f"Konnte keinen Link generieren für {file_path}: {e}")
        return None

def download_video_data(video_url, output_path):
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': f'{output_path}/%(title)s [%(id)s].%(ext)s',
        # WICHTIG: Hier die Anpassung für Youtube 403 Errors
        'impersonate': 'chrome', 
        'source_address': '0.0.0.0', 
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
            'thumb_local': thumb_filename,
            'filename_base': os.path.basename(os.path.splitext(base_filename)[0])
        }

def main():
    if not os.path.exists(TEMP_DIR):
        os.makedirs(TEMP_DIR)

    dbx = connect_to_dropbox()
    existing_filenames = get_existing_files(dbx)
    
    print(f"Analysiere Playlist: {PLAYLIST_URL}")
    ydl_opts_list = {'extract_flat': True, 'quiet': True}
    
    with yt_dlp.YoutubeDL(ydl_opts_list) as ydl:
        playlist_info = ydl.extract_info(PLAYLIST_URL, download=False)

    final_json_data = []

    if 'entries' in playlist_info:
        for entry in playlist_info['entries']:
            video_id = entry['id']
            video_title = entry['title']
            
            # Pfad-Variablen initialisieren
            audio_db_path = None
            thumb_db_path = None

            # 1. Prüfen ob Datei schon in Dropbox liegt
            found_audio_name = None
            found_thumb_name = None
            
            for fname in existing_filenames:
                if video_id in fname and fname.endswith('.mp3'):
                    found_audio_name = fname
                    base = os.path.splitext(fname)[0]
                    for ext in ['.jpg', '.webp', '.png']:
                        if (base + ext) in existing_filenames:
                            found_thumb_name = base + ext
                            break
            
            if found_audio_name and found_thumb_name:
                print(f"Bereits vorhanden: {video_title}")
                audio_db_path = f"{DROPBOX_FOLDER}/{found_audio_name}"
                thumb_db_path = f"{DROPBOX_FOLDER}/{found_thumb_name}"
                
            else:
                print(f"NEU - Lade herunter: {video_title}")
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
                    os.remove(data['audio_local'])
                    if data['thumb_local']:
                        os.remove(data['thumb_local'])
                        
                except Exception as e:
                    print(f"Fehler beim Verarbeiten von {video_title}: {e}")
                    # WICHTIG: Wenn Download fehlschlägt, Song überspringen!
                    continue

            # Wenn wir hier sind, haben wir Pfade (entweder existierende oder neue)
            if audio_db_path:
                audio_link = get_shared_link(dbx, audio_db_path)
                thumb_link = get_shared_link(dbx, thumb_db_path) if thumb_db_path else ""
                
                final_json_data.append({
                    "title": video_title,
                    "songUrl": audio_link,
                    "thumbnailUrl": thumb_link
                })

    # JSON erstellen und hochladen
    print(f"Erstelle JSON mit {len(final_json_data)} Songs...")
    json_str = json.dumps(final_json_data, indent=2)
    json_bytes = json_str.encode('utf-8')
    
    dbx.files_upload(
        json_bytes, 
        f"{DROPBOX_FOLDER}/{JSON_FILENAME}", 
        mode=WriteMode('overwrite')
    )
    
    local_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'songs.json')
    os.makedirs(os.path.dirname(local_path), exist_ok=True)
    with open(local_path, 'w', encoding='utf-8') as f:
        json.dump(final_json_data, f, indent=2)
        
    print(f"Fertig! songs.json ({len(final_json_data)} Einträge) aktualisiert.")

    if os.path.exists(TEMP_DIR):
        try:
            os.rmdir(TEMP_DIR)
        except:
            pass

if __name__ == "__main__":
    main()
