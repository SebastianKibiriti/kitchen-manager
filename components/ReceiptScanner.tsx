'use client';

import { useRef, useState } from 'react';
import Tesseract from 'tesseract.js';

interface ReceiptScannerProps {
  onItemParsed: (item: any) => void;
}

export default function ReceiptScanner({ onItemParsed }: ReceiptScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraOn(true);
    } catch (err) {
      console.error('Camera error', err);
      setError('Could not access camera');
    }
  };

  const stopCamera = () => {
    setIsCameraOn(false);
    const stream = videoRef.current?.srcObject as MediaStream | undefined;
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const processImageDataUrl = async (dataUrl: string) => {
    setError(null);
    setIsProcessing(true);
    try {
      const worker = await Tesseract.createWorker({ logger: m => console.log('Tesseract', m) });
      await worker.load();
      await worker.loadLanguage('eng');
      await worker.initialize('eng');

      const { data: { text } } = await worker.recognize(dataUrl);
      console.log('OCR text:', text);

      await worker.terminate();

      // Send recognized text to parse endpoint
      const resp = await fetch('/api/voice/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcription: text, context: 'inventory' }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: 'Parse request failed' }));
        console.error('Parse failed:', err);
        setError('Error parsing receipt');
        return;
      }

      const parsed = await resp.json();
      console.log('Parsed from receipt:', parsed);
      // If parser returned multiple items, prefill the first one; otherwise pass parsed object directly
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
        console.log(`Receipt contained ${parsed.items.length} items, prefilling first item`);
        onItemParsed(parsed.items[0]);
      } else if (parsed && parsed.name) {
        onItemParsed(parsed);
      } else if (parsed && parsed.items && parsed.items.length === 0) {
        setError('No items found on receipt');
      } else {
        // unknown shape, pass along for debugging
        onItemParsed(parsed);
      }
    } catch (err) {
      console.error('Receipt processing error', err);
      setError('Failed to process receipt image');
    } finally {
      setIsProcessing(false);
    }
  };

  const captureAndProcess = async () => {
    try {
      setError(null);

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) throw new Error('Camera not ready');

      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context not available');

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');

      await processImageDataUrl(dataUrl);
    } catch (err) {
      console.error('Capture error', err);
      setError('Failed to capture image');
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const result = reader.result as string | null;
      if (result) {
        await processImageDataUrl(result);
      }
    };
    reader.onerror = (err) => {
      console.error('File read error', err);
      setError('Failed to read file');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        {!isCameraOn ? (
          <button onClick={startCamera} className="px-3 py-2 bg-primary-500 text-black rounded">Open Camera</button>
        ) : (
          <button onClick={stopCamera} className="px-3 py-2 bg-red-500 text-black rounded">Close Camera</button>
        )}

        <button onClick={captureAndProcess} disabled={!isCameraOn || isProcessing} className="px-3 py-2 bg-primary-500 text-black rounded disabled:opacity-50">Capture & Scan</button>

        <label className="inline-flex items-center gap-2 px-3 py-2 bg-gray-100 border rounded cursor-pointer">
          <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          Upload Image
        </label>
      </div>

      <div className="w-full bg-gray-50 border rounded overflow-hidden">
        <video ref={videoRef} className="w-full h-auto" />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      {isProcessing && <p className="text-sm text-gray-600">Processing receipt...</p>}
      {error && <p className="text-sm text-red-600">Error: {error}</p>}
    </div>
  );
}
