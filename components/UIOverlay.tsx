import React, { useRef, useState, useEffect } from 'react';
import { useStore } from '../store';
import { AppState, HandGesture } from '../types';

const UIOverlay: React.FC = () => {
  const { appState, gesture, setUserPhotos } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 0: Question, 1: Instruction, 2: Done
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [isFading, setIsFading] = useState(false);

  const handleNext = () => {
    setIsFading(true);
    setTimeout(() => {
        setOnboardingStep(prev => prev + 1);
        setIsFading(false);
    }, 500);
  };

  useEffect(() => {
    if (appState === AppState.READY && onboardingStep === 1) {
        const timer = setTimeout(() => {
            handleNext();
        }, 5000);
        return () => clearTimeout(timer);
    }
  }, [appState, onboardingStep]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const urls = files.map(file => URL.createObjectURL(file as Blob));
      setUserPhotos(urls);
    }
  };

  if (appState === AppState.LOADING) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#F8FAFC] z-[100] text-slate-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink-400 mx-auto mb-6"></div>
          <h2 className="text-xl font-light tracking-[0.3em] uppercase">Lager Magi...</h2>
          <p className="text-slate-500 mt-2 text-xs uppercase tracking-widest">Venter på kamera</p>
        </div>
      </div>
    );
  }

  if (appState === AppState.ERROR) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#F8FAFC] z-[100] text-slate-800">
        <div className="text-center p-8 border border-red-300 rounded bg-white/50 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-red-800">Noe gikk galt</h2>
          <p className="text-sm mt-2">Vi får ikke tilgang til kameraet ditt.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-[70] flex flex-col p-4 md:p-6 font-sans">
      
      {/* Onboarding Modals */}
      {onboardingStep < 2 && (
         <div className={`absolute inset-0 flex items-center justify-center z-[110] bg-black/40 backdrop-blur-sm transition-opacity duration-500 ${isFading ? 'opacity-0' : 'opacity-100'}`}>
            <div className="bg-white/90 backdrop-blur-md p-8 md:p-10 rounded-3xl shadow-2xl border border-pink-100 max-w-md w-full mx-4 text-center pointer-events-auto transform transition-all duration-500 scale-100">
                {onboardingStep === 0 && (
                    <div className="space-y-8 animate-fadeIn">
                        <h2 className="text-3xl font-light text-slate-800">Hei, Vera :)</h2>
                        <p className="text-xl text-slate-600 font-light leading-relaxed">Er du klar for å slippe løs magien din?</p>
                        <div className="flex gap-6 justify-center mt-6">
                            <button 
                                onClick={handleNext}
                                className="px-8 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-full font-medium text-lg transition-all shadow-sm hover:shadow-md hover:scale-105"
                            >
                                Ja
                            </button>
                            <button 
                                onClick={handleNext}
                                className="px-8 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-full font-medium text-lg transition-all shadow-sm hover:shadow-md hover:scale-105"
                            >
                                Nei
                            </button>
                        </div>
                    </div>
                )}
                
                {onboardingStep === 1 && (
                    <div className="space-y-6 animate-fadeIn">
                        <p className="text-xl text-slate-700 font-light leading-relaxed">
                            Vis hånden din til kameraet for å gjøre magien din.
                        </p>
                    </div>
                )}
            </div>
         </div>
      )}

      {/* Main UI - Only visible after onboarding */}
      <div className={`flex-1 flex flex-col justify-between transition-opacity duration-1000 ${onboardingStep === 2 ? 'opacity-100' : 'opacity-0'}`}>
          {/* Header */}
          <div className="flex justify-between items-start">
            <div className="max-w-[70%]">
              <h1 className="text-xs md:text-lg font-light tracking-[0.15em] uppercase text-slate-800 mix-blend-darken leading-relaxed">
                Vis hånden din til kameraet for å gjøre magien din
              </h1>
            </div>
          </div>
          
          {/* Upload Button */}
          <div className="absolute top-4 right-4 w-32 z-[80] flex justify-center pointer-events-auto">
             <input 
                type="file" 
                multiple 
                accept="image/*" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleUpload} 
              />
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-white/70 backdrop-blur-md border border-white/50 text-slate-800 text-[10px] font-light tracking-[0.15em] uppercase px-3 py-1 rounded-full shadow-sm hover:shadow-md transition-all whitespace-nowrap"
             >
                Last opp bilder
             </button>
          </div>

          {/* Instruction Bar */}
          <div className="flex justify-center pointer-events-auto absolute bottom-4 w-full left-0 px-2 md:bottom-8 md:px-0">
            <div className="bg-white/70 backdrop-blur-md border border-white/50 px-2 py-2 md:px-6 md:py-2.5 rounded-full shadow-sm flex gap-2 md:gap-6 items-center justify-between md:justify-center w-auto max-w-full overflow-hidden">
                
                <div className="flex flex-col items-center justify-center text-center gap-0.5 group cursor-default">
                   <span className="text-xs md:text-sm font-light tracking-[0.15em] uppercase whitespace-nowrap leading-none text-slate-800">KNYTTNEVE</span>
                   <span className="text-[10px] md:text-xs font-light normal-case whitespace-nowrap leading-none text-slate-800">Samle</span>
                </div>
                
                <div className="w-px h-6 md:h-8 bg-slate-400/20"></div>

                <div className="flex flex-col items-center justify-center text-center gap-0.5 group cursor-default">
                   <span className="text-xs md:text-sm font-light tracking-[0.15em] uppercase whitespace-nowrap leading-none text-slate-800">ÅPEN HÅND</span>
                   <span className="text-[10px] md:text-xs font-light normal-case whitespace-nowrap leading-none text-slate-800">Spre</span>
                </div>

                <div className="w-px h-6 md:h-8 bg-slate-400/20"></div>

                <div className="flex flex-col items-center justify-center text-center gap-0.5 group cursor-default">
                   <span className="text-xs md:text-sm font-light tracking-[0.15em] uppercase whitespace-nowrap leading-none text-slate-800">KLYPE</span>
                   <span className="text-[10px] md:text-xs font-light normal-case whitespace-nowrap leading-none text-slate-800">Zoom</span>
                </div>

                <div className="w-px h-6 md:h-8 bg-slate-400/20"></div>
                
                <div className="flex flex-col items-center justify-center text-center gap-0.5 group cursor-default">
                   <span className="text-xs md:text-sm font-light tracking-[0.15em] uppercase whitespace-nowrap leading-none text-slate-800">BEVEGELSE</span>
                   <span className="text-[10px] md:text-xs font-light normal-case whitespace-nowrap leading-none text-slate-800">Roter</span>
                </div>

            </div>
          </div>
      </div>
    </div>
  );
};

export default UIOverlay;