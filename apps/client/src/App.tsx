import { useEffect, useState } from 'react';
import { PROTOCOL_VERSION } from '@explore/shared';
import GpsProbe from './geo/GpsProbe';


export default function App() {
  const [status, setStatus] = useState('verifica in corso...');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setStatus(`server ok (protocollo ${d.protocol})`))
      .catch(() => setStatus('server non raggiungibile (modalità offline?)'));
  }, []);

  return (
     <main style={{ padding: 16, fontFamily: 'sans-serif' }}>
      <h1>ExpLore</h1>
      <p>Protocollo client: {PROTOCOL_VERSION}</p>
      <p>Stato: {status}</p>
      <GpsProbe />
    </main>
  );
}
