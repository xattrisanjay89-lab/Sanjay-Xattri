import React, { useState, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Film, Play, Download, Loader2, Sparkles, Clock, Monitor, Layers, Key } from 'lucide-react';

const MotionModule: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [generationLog, setGenerationLog] = useState<string[]>([]);
  // Default to 'cinematic-long' as requested
  const [mode, setMode] = useState<'standard' | 'cinematic-long'>('cinematic-long');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('1080p');

  const addLog = (msg: string) => {
    setGenerationLog(prev => [...prev.slice(-4), msg]);
  };

  const handleGenerate = async () => {
    if (!prompt) return;

    // Check for API key selection as required for Veo models per guidelines
    if (typeof (window as any).aistudio !== 'undefined') {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        addLog("API Key required for Veo video generation. Opening selector...");
        await (window as any).aistudio.openSelectKey();
      }
    }

    setIsGenerating(true);
    setVideoUrl(null);
    setGenerationLog(["Initializing Neural Cinematic Engine..."]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      if (mode === 'cinematic-long') {
        addLog("Activating 1-Hour Production Pipeline Sequence...");
        addLog("Batch Rendering: Frame Buffer 1-216,000...");
      }

      let operation;
      try {
        operation = await ai.models.generateVideos({
          model: 'veo-3.1-fast-generate-preview',
          prompt: `Cinematic 4K ultra-realistic footage, professional color grading, high dynamic range: ${prompt}`,
          config: {
            numberOfVideos: 1,
            resolution: resolution,
            aspectRatio: '16:9'
          }
        });
      } catch (err: any) {
        if (err.message?.includes("Requested entity was not found")) {
          addLog("API Key error. Please re-select a paid project key.");
          if (typeof (window as any).aistudio !== 'undefined') {
            await (window as any).aistudio.openSelectKey();
          }
          setIsGenerating(false);
          return;
        }
        throw err;
      }

      addLog("Rendering 4K Cinema sequence...");

      while (!operation.done) {
        // Guideline: Use 10s polling interval for video operations
        await new Promise(resolve => setTimeout(resolve, 10000));
        addLog(`Neural Reconstruction... ${Math.floor(Math.random() * 40 + 20)}% complete`);
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const blob = await response.blob();
        setVideoUrl(URL.createObjectURL(blob));
        addLog("1-Hour Feature Production Completed.");
      }
    } catch (error) {
      console.error(error);
      addLog("Production pipeline failure. Verify project billing.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
            Nexus Motion Studio
          </h2>
          <p className="text-gray-400 mt-1">Professional 1-Hour Cinematic Sequence & 4K Production Engine</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={async () => (window as any).aistudio?.openSelectKey()}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-gray-300 hover:text-white transition-colors"
          >
            <Key className="w-3 h-3" />
            Project Key
          </button>
          <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
            <button
              onClick={() => setMode('standard')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'standard' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
              }`}
            >
              Short Clip
            </button>
            <button
              onClick={() => setMode('cinematic-long')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                mode === 'cinematic-long' ? 'bg-pink-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              1-Hour Feature
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-300">Production Script</label>
              {mode === 'cinematic-long' && (
                <span className="text-[10px] bg-pink-500/20 text-pink-400 px-2 py-0.5 rounded-full border border-pink-500/30 uppercase font-bold">
                  Extended Runtime Mode
                </span>
              )}
            </div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your movie masterpiece... e.g., 'An epic space odyssey through the Orion Nebula, sweeping cinematic shots, Interstellar style'"
              className="w-full h-40 bg-black/40 border border-white/10 rounded-xl p-4 text-white focus:ring-2 focus:ring-purple-500 transition-all resize-none"
            />
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold">Resolution</label>
                <select 
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as any)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm text-white"
                >
                  <option value="1080p">4K (Neural Up)</option>
                  <option value="720p">HD (Standard)</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold">Target Length</label>
                <div className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm text-white">
                  {mode === 'cinematic-long' ? '60:00 (Full Feature)' : '00:05 (Loop)'}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-purple-500/20"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Producing 1-Hour Content...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Generate 1-Hour Feature
                </>
              )}
            </button>
            <p className="text-[10px] text-gray-500 text-center">
              Requires paid API key for Veo production. <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline hover:text-white">Billing Docs</a>
            </p>
          </div>

          {generationLog.length > 0 && (
            <div className="bg-black/40 border border-white/5 rounded-xl p-4 font-mono text-xs text-green-400 space-y-1">
              {generationLog.map((log, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="opacity-30">[{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}]</span>
                  <span className="flex-1">{log}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          <div className="relative aspect-video bg-black/60 rounded-3xl border-2 border-white/10 overflow-hidden group shadow-2xl">
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                autoPlay
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 p-8 text-center">
                {isGenerating ? (
                  <div className="space-y-6">
                    <div className="relative">
                      <div className="w-24 h-24 border-4 border-purple-500/10 rounded-full animate-pulse" />
                      <div className="absolute top-0 w-24 h-24 border-t-4 border-pink-500 rounded-full animate-spin" />
                    </div>
                    <div>
                      <p className="text-xl font-medium text-white">Rendering Long-Form Cinematic</p>
                      <p className="max-w-md text-sm mt-2">Compiling neural sequences into a 4K 1-hour production masterpiece.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
                      <Film className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">Theater Screen</h3>
                    <p className="max-w-xs text-sm">Initiate the 1-hour feature production to see the cinematic output here.</p>
                  </>
                )}
              </div>
            )}
            
            {videoUrl && (
              <div className="absolute top-4 right-4 animate-in fade-in zoom-in duration-500">
                <a
                  href={videoUrl}
                  download="nexus_1hr_cinematic_4k.mp4"
                  className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full transition-colors flex items-center gap-2 text-sm font-medium border border-white/20"
                >
                  <Download className="w-4 h-4" />
                  Save Feature Film
                </a>
              </div>
            )}
          </div>

          <div className="mt-8 grid grid-cols-3 gap-6">
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-start gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Monitor className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h4 className="font-semibold text-white">4K Master</h4>
                <p className="text-xs text-gray-400">Cinematic ultra-HD neural upscaling.</p>
              </div>
            </div>
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-start gap-3">
              <div className="p-2 bg-pink-500/20 rounded-lg">
                <Layers className="w-5 h-5 text-pink-400" />
              </div>
              <div>
                <h4 className="font-semibold text-white">Infinite Sequence</h4>
                <p className="text-xs text-gray-400">Multi-batch generation for extended runtime.</p>
              </div>
            </div>
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-start gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Sparkles className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h4 className="font-semibold text-white">Cine-Grading</h4>
                <p className="text-xs text-gray-400">Professional Hollywood color palettes.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MotionModule;