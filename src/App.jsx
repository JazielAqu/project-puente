import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const socket = io("http://localhost:3001", {
    autoConnect: false
  })

function App() {
  const [apiStatus, setApiStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchHello = async () => {
      setApiStatus('loading');
      try {
        const response = await fetch(`${API_URL}`);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = await response.json();
        setMessage(data.message || 'Connected to API.');
        setApiStatus('success');
      } catch (error) {
        setApiStatus('error');
        setMessage(error.message || 'Could not connect to API.');
      }
    };

    fetchHello();

    // connect in to server
    // use it in the useEffect so it only connects once
    // (else connects like 5 times)
    socket.connect()

    socket.on('connect', () => {
      socket.on('welcome', (data) => {
        console.log('msg from server!: ', data)
      })
    })

    socket.emit('msg', "Haiiiiiiiii")

    // make sure to clean up connection 
    // remove listeners and disconnect
    return () => {
      socket.off('connect')
      socket.disconnect()
    }
  }, []);

  return (
    <main className="app">
      <section className="card">
        <h1>Puente Frontend Scaffold</h1>
        <p>Frontend is running. Next step is connecting live lesson features.</p>

        <h2>API Hello Check</h2>
        <p>
          <strong>API URL:</strong> <code>{API_URL}</code>
        </p>
        <p>
          <strong>Status:</strong> {apiStatus}
        </p>
        <p>
          <strong>Message:</strong> {message || 'Waiting for response...'}
        </p>
      </section>
    </main>
  );
}

export default App;
