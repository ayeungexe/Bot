export function createWebSocket(onMessage: (data: any) => void): WebSocket {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // Use the specific path for our bot WebSocket
  const ws = new WebSocket(`${protocol}//${window.location.host}/bot-ws`);
  
  ws.onopen = () => {
    console.log('Bot WebSocket connected');
  };
  
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error('WebSocket message parse error:', error);
    }
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
  
  ws.onclose = () => {
    console.log('Bot WebSocket disconnected');
  };
  
  return ws;
}
