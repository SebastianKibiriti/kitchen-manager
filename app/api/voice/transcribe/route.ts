import { NextRequest, NextResponse } from 'next/server';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '20mb',
    },
  },
};

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as Blob;

    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      );
    }

    const assemblyAIKey = process.env.ASSEMBLYAI_API_KEY;
    if (!assemblyAIKey) {
      console.error('ASSEMBLYAI_API_KEY not configured');
      return NextResponse.json(
        { error: 'Transcription service not configured' },
        { status: 500 }
      );
    }

    // Convert audio to base64
    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');

    // Submit audio for transcription
    const submitResponse = await fetch('https://api.assemblyai.com/v2/upload', {
      method: 'POST',
      headers: {
        Authorization: assemblyAIKey,
      },
      body: Buffer.from(arrayBuffer),
    });

    if (!submitResponse.ok) {
      const error = await submitResponse.text();
      console.error('AssemblyAI upload error:', error);
      throw new Error('Failed to upload audio to AssemblyAI');
    }

    const uploadData = await submitResponse.json();
    const audioUrl = uploadData.upload_url;

    // Create transcription job
    const transcribeResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        Authorization: assemblyAIKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audio_url: audioUrl,
        language_code: 'en',
      }),
    });

    if (!transcribeResponse.ok) {
      const error = await transcribeResponse.text();
      console.error('AssemblyAI transcribe error:', error);
      throw new Error('Failed to transcribe audio');
    }

    const transcriptData = await transcribeResponse.json();
    const transcriptId = transcriptData.id;

    // Poll for completion
    let transcript = transcriptData;
    let attempts = 0;
    const maxAttempts = 60; // 60 seconds max

    while (transcript.status !== 'completed' && transcript.status !== 'error' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second before polling

      const statusResponse = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
        headers: {
          Authorization: assemblyAIKey,
        },
      });

      if (!statusResponse.ok) {
        throw new Error('Failed to check transcription status');
      }

      transcript = await statusResponse.json();
      attempts++;
    }

    if (transcript.status === 'error') {
      console.error('AssemblyAI transcription error:', transcript.error);
      return NextResponse.json(
        { error: 'Failed to transcribe audio. Please try again.' },
        { status: 400 }
      );
    }

    if (transcript.status !== 'completed') {
      console.error('Transcription timeout');
      return NextResponse.json(
        { error: 'Transcription took too long. Please try again.' },
        { status: 400 }
      );
    }

    const transcription = transcript.text;

    if (!transcription) {
      return NextResponse.json(
        { error: 'Could not transcribe audio. Please speak clearly.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ transcription });
  } catch (error) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { error: 'Failed to transcribe audio' },
      { status: 500 }
    );
  }
}
