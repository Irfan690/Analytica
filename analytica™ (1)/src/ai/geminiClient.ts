export interface GenerateOptions {
  prompt: string;
  apiKey?: string;
}

export async function generateContent(options: GenerateOptions): Promise<string> {
  const apiKey = options.apiKey !== undefined 
    ? options.apiKey 
    : (typeof localStorage !== 'undefined' ? localStorage.getItem('gemini_api_key') || '' : '');

  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Gemini-Key': apiKey || ''
    },
    body: JSON.stringify({ prompt: options.prompt })
  });

  if (!response.ok) {
    let errMsg = `Status ${response.status}`;
    try {
      const errData = await response.json();
      if (errData && errData.error) {
        errMsg = errData.error;
      }
    } catch (e) {
      const text = await response.text();
      errMsg = text.replace(/<[^>]*>?/gm, '').trim().slice(0, 200) || errMsg;
    }
    throw new Error(`Gemini API Error: ${errMsg}`);
  }

  const data = await response.json();
  if (!data || typeof data.text !== 'string') {
    throw new Error('Invalid response payload from Gemini proxy');
  }

  return data.text;
}
