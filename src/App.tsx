/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Image as ImageIcon, Sparkles, Download, RotateCcw, X, Check, Sliders, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ImageModel, CapturedImage, DEFAULT_FILTERS, FilterSettings } from './models/ImageModel';
import { CameraController } from './controllers/CameraController';
import { GeminiService } from './services/GeminiService';
import { cn } from '@/lib/utils';

const model = new ImageModel();
const cameraController = new CameraController();
const geminiService = new GeminiService();

export default function App() {
  const [mode, setMode] = useState<'camera' | 'gallery' | 'enhance'>('camera');
  const [images, setImages] = useState<CapturedImage[]>([]);
  const [currentFilters, setCurrentFilters] = useState<FilterSettings>(DEFAULT_FILTERS);
  const [selectedImage, setSelectedImage] = useState<CapturedImage | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (mode === 'camera' && videoRef.current) {
      cameraController.startCamera(videoRef.current).catch(err => {
        setCameraError("Camera access denied or not available.");
      });
    } else {
      cameraController.stopCamera();
    }
  }, [mode]);

  const handleCapture = () => {
    if (videoRef.current) {
      setIsCapturing(true);
      try {
        const url = cameraController.captureImage(videoRef.current, currentFilters);
        const newImage: CapturedImage = {
          id: Math.random().toString(36).substr(2, 9),
          url,
          timestamp: Date.now(),
          filters: { ...currentFilters },
          isEnhanced: false,
        };
        model.addImage(newImage);
        setImages(model.getImages());
        setSelectedImage(newImage);
        setMode('enhance');
      } catch (err) {
        console.error(err);
      } finally {
        setIsCapturing(false);
      }
    }
  };

  const handleEnhance = async () => {
    if (!selectedImage) return;
    setIsEnhancing(true);
    try {
      const { enhancedImageBase64, description } = await geminiService.enhanceImage(selectedImage.url);
      const updatedImage = {
        ...selectedImage,
        url: enhancedImageBase64,
        isEnhanced: true,
        enhancementPrompt: description,
      };
      model.updateImage(selectedImage.id, updatedImage);
      setImages(model.getImages());
      setSelectedImage(updatedImage);
    } catch (err) {
      console.error(err);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const url = event.target?.result as string;
        const newImage: CapturedImage = {
          id: Math.random().toString(36).substr(2, 9),
          url,
          timestamp: Date.now(),
          filters: { ...DEFAULT_FILTERS },
          isEnhanced: false,
        };
        model.addImage(newImage);
        setImages(model.getImages());
        setSelectedImage(newImage);
        setMode('enhance');
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadImage = () => {
    if (!selectedImage) return;
    const link = document.createElement('a');
    link.href = selectedImage.url;
    link.download = `lumina-capture-${selectedImage.id}.jpg`;
    link.click();
  };

  const deleteImage = (id: string) => {
    // Simple delete logic
    const newImages = images.filter(img => img.id !== id);
    setImages(newImages);
    if (selectedImage?.id === id) setSelectedImage(null);
  };

  return (
    <div className="flex flex-col h-screen bg-black text-white font-sans overflow-hidden max-w-md mx-auto shadow-2xl border-x border-white/10">
      {/* Header */}
      <header className="p-4 flex justify-between items-center z-10 bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-500 to-rose-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">LUMINA</h1>
        </div>
        <div className="flex gap-2">
          {mode !== 'camera' && (
            <Button variant="ghost" size="icon" onClick={() => setMode('camera')}>
              <Camera className="w-5 h-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setMode('gallery')}>
            <ImageIcon className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Main View Area */}
      <main className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {mode === 'camera' && (
            <motion.div
              key="camera"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full flex flex-col"
            >
              <div className="relative flex-1 bg-zinc-900 overflow-hidden">
                {cameraError ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                    <X className="w-12 h-12 text-rose-500 mb-4" />
                    <p className="text-zinc-400">{cameraError}</p>
                    <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>Retry</Button>
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                    style={{ filter: cameraController.getFilterString(currentFilters) }}
                  />
                )}
                
                {/* Real-time Filter Overlay Labels */}
                <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 pointer-events-none">
                  {Object.entries(currentFilters).map(([key, val]) => (
                    val !== DEFAULT_FILTERS[key as keyof FilterSettings] && (
                      <Badge key={key} variant="secondary" className="bg-black/40 backdrop-blur-sm text-[10px] uppercase tracking-widest border-none">
                        {key}: {val}
                      </Badge>
                    )
                  ))}
                </div>
              </div>

              {/* Camera Controls */}
              <div className="p-8 bg-black flex flex-col gap-6">
                <div className="flex justify-around items-center">
                  <label className="cursor-pointer p-3 rounded-full hover:bg-white/10 transition-colors">
                    <ImageIcon className="w-6 h-6" />
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  </label>
                  
                  <button
                    onClick={handleCapture}
                    disabled={isCapturing || !!cameraError}
                    className={cn(
                      "w-20 h-20 rounded-full border-4 border-white flex items-center justify-center transition-transform active:scale-90",
                      isCapturing && "opacity-50"
                    )}
                  >
                    <div className="w-16 h-16 rounded-full bg-white" />
                  </button>

                  <button 
                    onClick={() => setCurrentFilters(DEFAULT_FILTERS)}
                    className="p-3 rounded-full hover:bg-white/10 transition-colors"
                  >
                    <RotateCcw className="w-6 h-6" />
                  </button>
                </div>

                {/* Filter Sliders */}
                <ScrollArea className="h-24">
                  <div className="flex gap-4 px-2">
                    <FilterControl 
                      label="Brightness" 
                      value={currentFilters.brightness} 
                      onChange={(v) => setCurrentFilters(f => ({ ...f, brightness: v }))} 
                      min={0} max={200}
                    />
                    <FilterControl 
                      label="Contrast" 
                      value={currentFilters.contrast} 
                      onChange={(v) => setCurrentFilters(f => ({ ...f, contrast: v }))} 
                      min={0} max={200}
                    />
                    <FilterControl 
                      label="Saturation" 
                      value={currentFilters.saturation} 
                      onChange={(v) => setCurrentFilters(f => ({ ...f, saturation: v }))} 
                      min={0} max={200}
                    />
                  </div>
                </ScrollArea>
              </div>
            </motion.div>
          )}

          {mode === 'gallery' && (
            <motion.div
              key="gallery"
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              className="h-full p-4"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Gallery</h2>
                <label className="cursor-pointer">
                  <Button variant="outline" size="sm">Import</Button>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>
              
              {images.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-zinc-500">
                  <ImageIcon className="w-12 h-12 mb-2 opacity-20" />
                  <p>No photos yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {images.map(img => (
                    <motion.div
                      key={img.id}
                      layoutId={img.id}
                      onClick={() => {
                        setSelectedImage(img);
                        setMode('enhance');
                      }}
                      className="aspect-square relative rounded-lg overflow-hidden cursor-pointer group"
                    >
                      <img src={img.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      {img.isEnhanced && (
                        <div className="absolute top-1 right-1">
                          <Sparkles className="w-3 h-3 text-orange-400" />
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {mode === 'enhance' && selectedImage && (
            <motion.div
              key="enhance"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="h-full flex flex-col"
            >
              <div className="flex-1 relative bg-zinc-950 flex items-center justify-center p-4">
                <img 
                  src={selectedImage.url} 
                  className="max-w-full max-h-full rounded-xl shadow-2xl" 
                  referrerPolicy="no-referrer"
                />
                {isEnhancing && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                      <Sparkles className="w-12 h-12 text-orange-500" />
                    </motion.div>
                    <p className="mt-4 font-medium tracking-widest text-sm">AI ENHANCING...</p>
                  </div>
                )}
              </div>

              <div className="p-6 bg-zinc-900 rounded-t-3xl shadow-inner">
                <div className="flex justify-between items-center mb-6">
                  <Button variant="ghost" size="icon" onClick={() => setMode('gallery')}>
                    <X className="w-6 h-6" />
                  </Button>
                  <div className="flex gap-2">
                    <Button 
                      variant="secondary" 
                      className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                      onClick={handleEnhance}
                      disabled={isEnhancing || selectedImage.isEnhanced}
                    >
                      <Sparkles className="w-4 h-4" />
                      {selectedImage.isEnhanced ? 'Enhanced' : 'AI Enhance'}
                    </Button>
                    <Button variant="secondary" size="icon" onClick={downloadImage}>
                      <Download className="w-5 h-5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-rose-500" onClick={() => deleteImage(selectedImage.id)}>
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                </div>

                {selectedImage.isEnhanced && selectedImage.enhancementPrompt && (
                  <div className="mb-4 p-3 bg-white/5 rounded-lg border border-white/10">
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">AI Insight</p>
                    <p className="text-xs text-zinc-300 italic">"{selectedImage.enhancementPrompt}"</p>
                  </div>
                )}

                <div className="flex justify-center">
                  <Button variant="outline" className="w-full rounded-full" onClick={() => setMode('camera')}>
                    Back to Camera
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation Bar */}
      <nav className="p-4 bg-black border-t border-white/5 flex justify-around items-center">
        <NavButton active={mode === 'camera'} icon={Camera} onClick={() => setMode('camera')} />
        <NavButton active={mode === 'gallery'} icon={ImageIcon} onClick={() => setMode('gallery')} />
        <NavButton active={mode === 'enhance'} icon={Sliders} onClick={() => {
          if (images.length > 0) {
            setSelectedImage(images[0]);
            setMode('enhance');
          } else {
            setMode('gallery');
          }
        }} />
      </nav>
    </div>
  );
}

function FilterControl({ label, value, onChange, min, max }: { label: string, value: number, onChange: (v: number) => void, min: number, max: number }) {
  return (
    <div className="flex flex-col gap-2 min-w-[120px]">
      <div className="flex justify-between text-[10px] uppercase tracking-widest text-zinc-500">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <Slider 
        value={[value]} 
        onValueChange={(v) => onChange(v[0])} 
        min={min} 
        max={max} 
        step={1}
        className="w-full"
      />
    </div>
  );
}

function NavButton({ active, icon: Icon, onClick }: { active: boolean, icon: any, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "p-3 rounded-2xl transition-all duration-300",
        active ? "bg-white text-black scale-110" : "text-zinc-500 hover:text-white"
      )}
    >
      <Icon className="w-6 h-6" />
    </button>
  );
}
