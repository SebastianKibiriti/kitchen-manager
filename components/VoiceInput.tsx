'use client';

import { useState, useRef } from 'react';

interface ParsedItem {
  name: string;
  category?: string;
  quantity?: number;
  unit?: string;
  expiration_date?: string | null;
  location?: string | null;
  confidence?: number;
  description?: string;
  servings?: number;
}

interface VoiceInputProps {
  onItemParsed: (item: ParsedItem) => void;
  isLoading?: boolean;
  context?: 'inventory' | 'meal';
}

// Global cooldown tracker to prevent quota exhaustion
let lastRequestTime = 0;
const REQUEST_DELAY_MS = 5000; // 5 second delay between requests

export default function VoiceInput({ onItemParsed, isLoading = false, context = 'inventory' }: VoiceInputProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      setError(null);
      setTranscription(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        await handleRecordingStop();
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (err) {
      setError('Microphone access denied. Please allow microphone access.');
      console.error('Recording error:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleRecordingStop = async () => {
    try {
      setIsProcessing(true);
      
      // Check if we need to wait due to rate limiting
      const now = Date.now();
      const timeSinceLastRequest = now - lastRequestTime;
      
      if (timeSinceLastRequest < REQUEST_DELAY_MS) {
        const waitTime = REQUEST_DELAY_MS - timeSinceLastRequest;
        const waitSeconds = Math.ceil(waitTime / 1000);
        
        setError('Please wait before trying again');
        console.warn(`Rate limit: waiting ${waitSeconds}s before next request`);
        
        // Show countdown
        for (let i = waitSeconds; i > 0; i--) {
          setCooldownSeconds(i);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        setCooldownSeconds(0);
        setError(null);
        setIsProcessing(false);
        return;
      }
      
      lastRequestTime = Date.now();
      setError(null);
      
      const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' });

      // Step 1: Transcribe
      const transcribeFormData = new FormData();
      transcribeFormData.append('audio', audioBlob);

      const transcribeResponse = await fetch('/api/voice/transcribe', {
        method: 'POST',
        body: transcribeFormData,
      });

      if (!transcribeResponse.ok) {
        console.error('Transcription failed:', transcribeResponse.statusText);
        throw new Error('Failed to transcribe audio');
      }

      const { transcription } = await transcribeResponse.json();
      setTranscription(transcription);

      // Step 2: Parse with Gemini
      const parseResponse = await fetch('/api/voice/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcription, context }),
      });

      if (!parseResponse.ok) {
        const errorData = await parseResponse.json();
        console.error('Parse error:', errorData);
        throw new Error('Failed to parse item information');
      }

      const parsedItem = await parseResponse.json();
      console.log('Parsed item:', parsedItem);
      
      if (parsedItem.confidence && parsedItem.confidence < 50) {
        setError('Low confidence. Please try again.');
        console.warn(`Low confidence parse (${parsedItem.confidence}%): "${transcription}"`);
      }

      onItemParsed(parsedItem);
      setTranscription(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process audio';
      console.error('Voice processing error:', errorMessage, err);
      setError('Error processing audio');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Recording Button */}
      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isProcessing || isLoading || cooldownSeconds > 0}
        className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
          isRecording
            ? 'bg-red-500 hover:bg-red-600 text-black animate-pulse'
            : 'bg-primary-500 hover:bg-primary-600 text-black'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <svg
          className="w-5 h-5"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          {isRecording ? (
            // Stop icon (square)
            <rect x="6" y="6" width="8" height="8" />
          ) : (
            // Microphone icon
            <>
              <path d="M10 2a3 3 0 00-3 3v5a3 3 0 106 0V5a3 3 0 00-3-3z" />
              <path d="M3.172 5.172a4 4 0 015.656 0M16.172 5.172a4 4 0 015.656 0" />
              <path d="M13 13a4 4 0 11-8 0m8 0a4 4 0 01-8 0m7.5 4H5.5a2 2 0 01-2-2v-1" />
            </>
          )}
        </svg>
        {cooldownSeconds > 0 
          ? `Wait ${cooldownSeconds}s...`
          : isRecording 
          ? 'Stop Recording' 
          : 'Start Speaking'
        }
      </button>

      {/* Transcription Display */}
      {transcription && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm font-medium text-blue-800 mb-1">Heard:</p>
          <p className="text-blue-700">{transcription}</p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-2 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">⚠️ Error</p>
        </div>
      )}

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800 animate-pulse">
            Processing audio...
          </p>
        </div>
      )}

      {/* Info */}
      <p className="text-xs text-gray-500 text-center">
        📢 Speak clearly. Example: "2 cups of milk, expires in 2 weeks"
        {cooldownSeconds > 0 && (
          <span className="block mt-1 text-orange-600 font-medium">Wait {cooldownSeconds}s...</span>
        )}
      </p>
    </div>
  );
}
