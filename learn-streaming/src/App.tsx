import { useState } from 'react'
import './App.css'

function App() {
  const [prompt, setPrompt] = useState('请给七月龄的小宝宝讲一个小兔子的故事');
  const [content, setContent] = useState('');
  const [stream, setStream] = useState(true);

  const handleSubmit = async(event: React.FormEvent) => {
    event.preventDefault();
    if(!prompt) return;
    setContent("思考中...");
    console.log('import.meta.env.VITE_DEEPSEEK_API_KEY', import.meta.env.VITE_DEEPSEEK_API_KEY);
    const endpoint = 'https://api.deepseek.com/chat/completions';
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_DEEPSEEK_API_KEY}`
    };
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          stream: stream,
        })
      });

      if(stream) {
        setContent("");
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let done = false;
        let buffer = '';

        while (!done && reader) {
          const { value, done: doneReading } = await reader.read();
          done = doneReading;
          const chunkValue = buffer + decoder.decode(value);
          buffer = '';

          const lines = chunkValue.split('\n').filter((line) => line.startsWith('data: '));

          for (const line of lines) {
            const incoming = line.slice(6);
            if(incoming === '[DONE]') {
              done = true;
              break;
            }
            try {
              const data = JSON.parse(incoming);
              const delta = data.choices[0].delta.content;
              if(delta) setContent(prev => prev + delta);
            } catch(ex) {
              buffer += `data: ${incoming}`;
            }
          }
        }
      } else {
        const data = await response.json();
        setContent(data.choices[0].message.content);
      }
    } catch (error) {
      console.error('Error:', error);
      setContent('生成故事时出错，请稍后重试');
    }
  };

  return (
    <div className="container">
      <h1>故事生成器</h1>
      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label htmlFor="prompt">故事请求:</label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="textarea"
          />
        </div>
        <div className="form-group checkbox-group">
          <input
            type="checkbox"
            id="stream"
            checked={stream}
            onChange={(e) => setStream(e.target.checked)}
          />
          <label htmlFor="stream">使用流式响应</label>
        </div>
        <button type="submit" className="button">
          生成故事
        </button>
        <div className="result">{content}</div>
      </form>
    </div>
  )
}

export default App
