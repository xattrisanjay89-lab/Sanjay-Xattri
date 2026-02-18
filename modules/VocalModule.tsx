import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic, Volume2, Play, Download, Loader2, Music, UserCheck, Search } from 'lucide-react';

const PREBUILT_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
const NARUTO_VOICES = [
  { name: 'Naruto Uzumaki', style: 'Energetic, Determined' },
  { name: 'Sasuke Uchiha', style: 'Cool, Distant' },
  { name: 'Kakashi Hatake', style: 'Relaxed, Sharp' },
  { name: 'Itachi Uchiha', style: 'Calm, Deep' },
  { name: 'Hinata Hyuga', style: 'Soft, Gentle' },
  { name: 'Pain / Yahiko', style: 'Godly, Authoritative' },
  { name: 'Madara Uchiha', style: 'Power-focused, Legendary' }
];

const VocalModule: React.FC = () => {
  const [text, setText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState('Zephyr');
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const decodeAudioData = async (
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  const handleGenerate = async () => {
    if (!text) return;
    setIsGenerating(true);
    setAudioUrl(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = NARUTO_VOICES.find(v => v.name === selectedVoice)
        ? `In the specific voice and personality of ${selectedVoice} from Naruto, say: ${text}`
        : `Say cheerfully: ${text}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: PREBUILT_VOICES.includes(selectedVoice) ? selectedVoice : 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const decodedBytes = decode(base64Audio);
        const audioBuffer = await decodeAudioData(decodedBytes, audioContext, 24000, 1);
        
        // Convert AudioBuffer to Blob for playback
        const wavBlob = bufferToWav(audioBuffer);
        const url = URL.createObjectURL(wavBlob);
        setAudioUrl(url);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper to convert AudioBuffer to a playable WAV Blob
  const bufferToWav = (abuffer: AudioBuffer) => {
    // Fixed: converted const block into individual declarations and used 'let' for mutated variables
    const numOfChan = abuffer.numberOfChannels;
    const length = abuffer.length * numOfChan * 2 + 44;
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    const channels = [];
    let i = 0;
    let sample = 0;
    let offset = 0;
    let pos = 0;

    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };
    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };

    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"
    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length = 16
    setUint16(1); // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
    setUint16(numOfChan * 2); // block-align
    setUint16(16); // 16-bit (hardcoded)
    setUint32(0x61746164); // "data" - chunk
    setUint32(length - pos - 4); // chunk length

    for (i = 0; i < abuffer.numberOfChannels; i++)
      channels.push(abuffer.getChannelData(i));

    let _pos = pos;
    while (_pos < length) {
      for (i = 0; i < numOfChan; i++) {
        sample = Math.max(-1, Math.min(1, channels[i][offset]));
        sample = (sample < 0 ? sample * 0x8000 : sample * 0x7FFF) | 0;
        view.setInt16(_pos, sample, true);
        _pos += 2;
      }
      offset++;
    }
    return new Blob([buffer], { type: "audio/wav" });
  };

  const filteredNaruto = NARUTO_VOICES.filter(v => v.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="border-b border-white/10 pb-6">
        <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
          Neural Vocal Synthesis
        </h2>
        <p className="text-gray-400 mt-1">Multi-speaker emotional TTS including Naruto Character Library</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              Select Neural Profile
            </h3>
            
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input 
                type="text" 
                placeholder="Search characters..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              <div className="space-y-2">
                <p className="text-[10px] text-gray-500 font-bold uppercase">Professional Voices</p>
                {PREBUILT_VOICES.map((v) => (
                  <button
                    key={v}
                    onClick={() => setSelectedVoice(v)}
                    className={`w-full text-left px-4 py-3 rounded-xl transition-all border ${
                      selectedVoice === v 
                        ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-900/20' 
                        : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-medium flex items-center justify-between">
                      {v}
                      {selectedVoice === v && <Play className="w-3 h-3 fill-current" />}
                    </div>
                    <div className="text-[10px] opacity-60">High-fidelity Studio Profile</div>
                  </button>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-white/5">
                <p className="text-[10px] text-gray-500 font-bold uppercase">Naruto Collection</p>
                {filteredNaruto.map((v) => (
                  <button
                    key={v.name}
                    onClick={() => setSelectedVoice(v.name)}
                    className={`w-full text-left px-4 py-3 rounded-xl transition-all border ${
                      selectedVoice === v.name 
                        ? 'bg-orange-600 border-orange-400 text-white shadow-lg shadow-orange-900/20' 
                        : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-medium flex items-center justify-between">
                      {v.name}
                      {selectedVoice === v.name && <Play className="w-3 h-3 fill-current" />}
                    </div>
                    <div className="text-[10px] opacity-60">{v.style}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8 shadow-2xl">
            <label className="block text-sm font-medium text-gray-300 mb-4">Input Text for Synthesis</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What should the chosen character say? (Multilingual support enabled)"
              className="w-full h-48 bg-black/40 border border-white/10 rounded-2xl p-6 text-xl text-white focus:ring-2 focus:ring-blue-500 transition-all resize-none placeholder:text-gray-600"
            />
            
            <div className="flex flex-col md:flex-row gap-4 mt-8">
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !text}
                className="flex-1 py-4 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl font-bold flex items-center justify-center gap-3 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-blue-500/20"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Synthesizing Neural Path...
                  </>
                ) : (
                  <>
                    <Volume2 className="w-6 h-6" />
                    Generate {selectedVoice} Voice
                  </>
                )}
              </button>
              
              {audioUrl && (
                <a
                  href={audioUrl}
                  download={`nexus_voice_${selectedVoice}.wav`}
                  className="px-8 py-4 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <Download className="w-5 h-5" />
                  Download
                </a>
              )}
            </div>

            {audioUrl && (
              <div className="mt-8 p-6 bg-blue-500/5 border border-blue-500/20 rounded-2xl animate-in zoom-in-95 duration-300">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                    <Music className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">Audio Rendered Successfully</p>
                    <p className="text-xs text-gray-400">Profile: {selectedVoice}</p>
                  </div>
                </div>
                <audio src={audioUrl} controls className="w-full mt-4 h-10 invert brightness-200" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center">
              <h4 className="text-2xl font-bold text-white">24kHz</h4>
              <p className="text-xs text-gray-400">Sample Rate</p>
            </div>
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-center">
              <h4 className="text-2xl font-bold text-white">PCM-16</h4>
              <p className="text-xs text-gray-400">Bit Depth</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VocalModule;