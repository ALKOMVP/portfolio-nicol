export async function readPublicGoogleDoc(
  id: string,
  apiKey?: string
): Promise<string | null> {
  if (apiKey) {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=text/plain&key=${encodeURIComponent(apiKey)}`
    );
    if (response.ok) return response.text();
  }

  const response = await fetch(`https://docs.google.com/document/d/${id}/export?format=txt`);
  if (!response.ok) return null;
  const text = await response.text();
  if (!text.trim() || text.includes('<html')) return null;
  return text;
}
