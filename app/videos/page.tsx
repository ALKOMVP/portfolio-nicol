'use client';

import { useState, useEffect } from 'react';
import { getGoogleDriveVideos } from '@/lib/api-storage';
import { useLanguage } from '@/contexts/LanguageContext';
import DriveLoader from '@/components/DriveLoader';

interface VideoFile {
  id: string;
  name: string;
  url: string;
  source?: 'google-drive';
  downloadUrl?: string;
  directUrl?: string;
  alternativeUrl?: string;
  viewUrl?: string;
}

function removeFileExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

export default function VideosPage() {
  const { t } = useLanguage();
  const [driveVideos, setDriveVideos] = useState<VideoFile[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<VideoFile | null>(null);

  useEffect(() => {
    const loadGoogleDriveVideos = async () => {
      try {
        const googleVideos = await getGoogleDriveVideos();
        const mappedVideos: VideoFile[] = googleVideos.map((v) => ({
          id: v.id,
          name: v.name,
          url: v.url,
          source: 'google-drive' as const,
          downloadUrl: v.downloadUrl,
          directUrl: v.directUrl,
          alternativeUrl: v.alternativeUrl,
          viewUrl: v.viewUrl,
        }));
        setDriveVideos(mappedVideos);
      } catch (error) {
        console.error('Error cargando videos de Google Drive:', error);
        setDriveVideos([]);
      } finally {
        setIsInitializing(false);
      }
    };

    loadGoogleDriveVideos();

    const interval = setInterval(() => {
      getGoogleDriveVideos()
        .then((videos) => {
          setDriveVideos(
            videos.map((v) => ({
              id: v.id,
              name: v.name,
              url: v.url,
              source: 'google-drive' as const,
              downloadUrl: v.downloadUrl,
              directUrl: v.directUrl,
              alternativeUrl: v.alternativeUrl,
              viewUrl: v.viewUrl,
            }))
          );
        })
        .catch((error) => {
          console.error('Error actualizando videos de Google Drive:', error);
        });
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen pt-16 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 mt-8">
          <h1 className="text-5xl md:text-6xl font-bold mb-4 gradient-text">
            {t.videos.title}
          </h1>
          <p className="text-gray-400 text-lg">{t.videos.subtitle}</p>
        </div>

        {isInitializing ? (
          <div className="glass rounded-2xl px-4">
            <DriveLoader label={t.videos.loading} />
          </div>
        ) : driveVideos.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-xl">{t.videos.noVideos}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {driveVideos.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  className="relative group glass rounded-lg overflow-hidden hover-glow text-left flex flex-col"
                  onClick={() => setSelectedVideo(video)}
                >
                  <div className="relative w-full h-64 bg-black flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={video.viewUrl || video.url}
                      alt={removeFileExtension(video.name)}
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/35 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-black text-2xl">
                        ▶
                      </span>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <h3
                      className="font-medium text-white text-sm md:text-base line-clamp-2"
                      title={removeFileExtension(video.name)}
                    >
                      {removeFileExtension(video.name)}
                    </h3>
                  </div>
                </button>
              ))}
            </div>

            {selectedVideo && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
                onClick={() => setSelectedVideo(null)}
              >
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="w-full h-full max-w-[95vw] max-h-[95vh] bg-black">
                    <iframe
                      src={selectedVideo.url}
                      className="w-full h-full border-0"
                      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                      allowFullScreen
                      title={selectedVideo.name}
                    />
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-black/70 px-4 py-2 rounded-lg">
                    <p className="text-white font-medium truncate mr-4">
                      {removeFileExtension(selectedVideo.name)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVideo(null);
                    }}
                    className="absolute top-4 right-4 bg-black/70 hover:bg-black/90 text-white rounded-full p-3 z-10"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
