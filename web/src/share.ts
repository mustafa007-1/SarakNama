/** The phone's own share sheet where there is one, otherwise a copied link. */
export async function share(text: string, url = location.href): Promise<'sent' | 'copied' | 'failed' | 'stopped'> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: 'SarakNama', text, url });
      return 'sent';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch (e) {
    return (e as Error).name === 'AbortError' ? 'stopped' : 'failed';
  }
}
