export function toDropboxRawUrl(input: string): string {
  try {
    const url = new URL(input)

    // Standard Share-Link -> raw=1
    if (url.hostname === "www.dropbox.com" || url.hostname === "dropbox.com") {
      url.searchParams.delete("dl")
      url.searchParams.set("raw", "1")
      return url.toString()
    }

    return input
  } catch {
    return input
  }
}
