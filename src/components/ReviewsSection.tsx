import React, { useState, useEffect } from 'react';
import { Star, ThumbsUp, MessageSquare, Send, User, AlertCircle } from 'lucide-react';
import { ComentarioRead } from '../types';
import { useClient } from '../context/ClientContext';
import * as api from '../services/api';

interface ReviewsSectionProps {
  targetType: 'alojamiento' | 'evento' | 'restaurante' | 'lugar';
  targetId: number;
  averageRating: number | null;
  totalReviews: number;
  onRatingUpdated?: (newAvg: number, newCount: number) => void;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  targetType,
  targetId,
  averageRating,
  totalReviews,
  onRatingUpdated,
}) => {
  const { currentClient, openAuthModal, showToast } = useClient();

  const [comentarios, setComentarios] = useState<ComentarioRead[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [stars, setStars] = useState(5);
  const [hoverStars, setHoverStars] = useState<number | null>(null);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [likingId, setLikingId] = useState<number | null>(null);

  // Local storage liked comments tracking per user
  const [likedIds, setLikedIds] = useState<number[]>([]);

  useEffect(() => {
    if (currentClient) {
      try {
        const saved = localStorage.getItem(`tucumax_liked_comments_${currentClient.id_cliente}`);
        setLikedIds(saved ? JSON.parse(saved) : []);
      } catch {
        setLikedIds([]);
      }
    } else {
      setLikedIds([]);
    }
  }, [currentClient?.id_cliente]);

  const computeAverage = (list: ComentarioRead[]): number | null => {
    if (!list || list.length === 0) return null;
    const sum = list.reduce((acc, c) => acc + (c.cant_estrellas || 0), 0);
    return Number((sum / list.length).toFixed(1));
  };

  const fetchComentarios = async () => {
    setLoading(true);
    try {
      const data = await api.getComentarios(targetType, targetId);
      setComentarios(data);
      if (data.length > 0) {
        const avg = computeAverage(data);
        if (avg !== null) {
          onRatingUpdated?.(avg, data.length);
        }
      }
    } catch (err) {
      console.warn('Error loading comments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComentarios();
  }, [targetType, targetId]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentClient) {
      openAuthModal('login');
      return;
    }

    if (!commentText.trim()) {
      setErrorMsg('Por favor escribí un comentario.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const payload: any = {
      descripcion: commentText.trim(),
      cant_estrellas: stars,
      cant_likes: 0,
      id_cliente: currentClient.id_cliente,
    };

    if (targetType === 'alojamiento') payload.id_alojamiento = targetId;
    else if (targetType === 'evento') payload.id_evento = targetId;
    else if (targetType === 'restaurante') payload.id_resto = targetId;
    else if (targetType === 'lugar') payload.id_lugar_turistico = targetId;

    try {
      await api.createComentario(targetType, payload);
      showToast('¡Gracias por compartir tu reseña!', 'success');
      setCommentText('');
      setStars(5);

      // Re-fetch comments immediately and update live average
      const updatedList = await api.getComentarios(targetType, targetId);
      setComentarios(updatedList);
      if (updatedList.length > 0) {
        const newAvg = computeAverage(updatedList);
        if (newAvg !== null) {
          onRatingUpdated?.(newAvg, updatedList.length);
        }
      }
    } catch (err: any) {
      console.error('Error posting comment:', err);
      setErrorMsg(err.message || 'Error al publicar la reseña.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (idComentario: number, isOwnComment: boolean) => {
    if (!currentClient) {
      showToast('Iniciá sesión para valorar las opiniones de otros viajeros.', 'info');
      openAuthModal('login');
      return;
    }

    if (isOwnComment) {
      showToast('No podés darle like a tu propia reseña.', 'info');
      return;
    }

    const alreadyLiked = likedIds.includes(idComentario);

    if (alreadyLiked) {
      // Toggle off in database and localStorage
      setLikingId(idComentario);
      try {
        const updated = await api.unlikeComentario(targetType, idComentario);
        const nextLiked = likedIds.filter((id) => id !== idComentario);
        setLikedIds(nextLiked);
        localStorage.setItem(
          `tucumax_liked_comments_${currentClient.id_cliente}`,
          JSON.stringify(nextLiked)
        );
        setComentarios((prev) =>
          prev.map((c) =>
            c.id_comentario === idComentario
              ? { ...c, cant_likes: updated.cant_likes }
              : c
          )
        );
        showToast('Quitaste tu like de este comentario.', 'info');
      } catch (err: any) {
        console.warn('Error unliking comment:', err);
      } finally {
        setLikingId(null);
      }
      return;
    }

    // Add like
    setLikingId(idComentario);
    try {
      const updated = await api.likeComentario(targetType, idComentario);
      const nextLiked = [...likedIds, idComentario];
      setLikedIds(nextLiked);
      localStorage.setItem(
        `tucumax_liked_comments_${currentClient.id_cliente}`,
        JSON.stringify(nextLiked)
      );
      setComentarios((prev) =>
        prev.map((c) =>
          c.id_comentario === idComentario ? { ...c, cant_likes: updated.cant_likes } : c
        )
      );
      showToast('¡Te gustó este comentario!', 'success');
    } catch (err: any) {
      console.warn('Error liking comment:', err);
    } finally {
      setLikingId(null);
    }
  };

  // Dynamic real-time calculation
  const dynamicAvg = comentarios.length > 0 ? computeAverage(comentarios) : averageRating;
  const currentCount = comentarios.length > 0 ? comentarios.length : totalReviews;

  return (
    <div className="pt-8 border-t border-[#ebebeb] space-y-6">
      {/* Header with live calculated average */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 fill-[#222222] text-[#222222]" />
          <h3 className="text-[20px] font-bold text-[#222222]">
            {dynamicAvg !== null && dynamicAvg !== undefined ? dynamicAvg.toFixed(1) : 'Reseñas'} •{' '}
            <span className="font-normal text-[#6a6a6a]">
              {currentCount} {currentCount === 1 ? 'reseña' : 'reseñas'}
            </span>
          </h3>
        </div>
      </div>

      {/* Review submission form */}
      <div className="bg-[#f7f7f7] rounded-2xl p-5 border border-[#ebebeb]">
        {currentClient ? (
          <form onSubmit={handleSubmitReview} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="text-xs font-semibold text-[#222222] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#ff385c] shrink-0" />
                <span>
                  Dejá tu calificación como{' '}
                  <strong className="text-[#222222]">{currentClient.nombre}</strong>:
                </span>
              </span>

              {/* Star selector (24px w-6 h-6 with gold #FFB400 and interactive hover) */}
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((val) => {
                  const isFilled = (hoverStars ?? stars) >= val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onMouseEnter={() => setHoverStars(val)}
                      onMouseLeave={() => setHoverStars(null)}
                      onClick={() => setStars(val)}
                      className="p-0.5 hover:scale-120 transition-transform cursor-pointer"
                      title={`${val} estrellas`}
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          isFilled
                            ? 'fill-[#FFB400] text-[#FFB400]'
                            : 'text-[#D1D5DB] fill-transparent'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Textarea full width with stylish submit button below aligned right */}
            <div className="space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Compartí tu opinión con otros viajeros sobre la atención, instalaciones o gastronomía..."
                className="w-full p-3.5 text-xs bg-white rounded-xl border border-[#ebebeb] focus:outline-none focus:border-[#222222] text-[#222222] placeholder-[#6a6a6a] resize-none transition-all shadow-2xs"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-[#6a6a6a]">
                  Tu reseña será visible para toda la comunidad de Tucumax.
                </span>
                <button
                  type="submit"
                  disabled={submitting || !commentText.trim()}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-xs font-bold rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Publicando...' : 'Publicar reseña'}</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#6a6a6a]">
              <User className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
              <span>Iniciá sesión para publicar tu opinión y calificar este lugar.</span>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-[16px] py-2 bg-white border border-[#ebebeb] hover:border-[#222222] text-[#222222] font-semibold rounded-full transition-colors cursor-pointer shrink-0"
            >
              Ingresar / Registrarse
            </button>
          </div>
        )}
      </div>

      {/* List of comments */}
      {loading ? (
        <div className="py-6 text-center text-xs text-[#6a6a6a]">Cargando reseñas...</div>
      ) : comentarios.length === 0 ? (
        <p className="text-xs text-[#6a6a6a] italic py-2">
          Aún no hay reseñas publicadas. ¡Sé el primero en compartir tu experiencia!
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {comentarios.map((c) => {
            const author = c.cliente
              ? `${c.cliente.nombre} ${c.cliente.apellido.charAt(0)}.`
              : 'Viajero Tucumax';

            const pubDate = new Date(c.fecha_publicacion).toLocaleDateString('es-AR', {
              month: 'long',
              year: 'numeric',
            });

            return (
              <div
                key={c.id_comentario}
                className="p-5 rounded-2xl border border-[#ebebeb] bg-white space-y-3 hover:border-[#c1c1c1] transition-colors"
              >
                {/* Author row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#ebebeb] text-[#222222] font-semibold text-xs flex items-center justify-center">
                      {author.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-[13px] font-semibold text-[#222222] leading-none">
                        {author}
                      </h4>
                      <span className="text-[11px] text-[#6a6a6a] capitalize">{pubDate}</span>
                    </div>
                  </div>

                  {/* Stars */}
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3 h-3 ${
                          idx < c.cant_estrellas
                            ? 'fill-[#222222] text-[#222222]'
                            : 'text-[#ebebeb]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Text */}
                <p className="text-[13px] text-[#222222] leading-relaxed line-clamp-3">
                  {c.descripcion}
                </p>

                {/* Like button with auto-like prohibition & 1-like toggle */}
                <div className="pt-1 flex items-center justify-end">
                  {(() => {
                    const isOwnComment = Boolean(
                      currentClient && c.id_cliente === currentClient.id_cliente
                    );
                    const hasLiked = likedIds.includes(c.id_comentario);

                    if (isOwnComment) {
                      return (
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] text-[#a0a0a0] cursor-not-allowed select-none"
                          title="No podés votar tu propia reseña"
                        >
                          <ThumbsUp className="w-3.5 h-3.5 text-[#c1c1c1]" />
                          <span>{c.cant_likes} {c.cant_likes === 1 ? 'like' : 'likes'}</span>
                          <span className="text-[10px] text-gray-400 font-normal">(Tu reseña)</span>
                        </span>
                      );
                    }

                    return (
                      <button
                        type="button"
                        onClick={() => handleLike(c.id_comentario, false)}
                        disabled={likingId === c.id_comentario}
                        title={
                          hasLiked
                            ? 'Ya te gusta este comentario (hacé clic para quitar tu like)'
                            : 'Indicar que te gusta este comentario'
                        }
                        className={`inline-flex items-center gap-1.5 text-[11px] transition-all cursor-pointer ${
                          hasLiked
                            ? 'text-[#ff385c] font-semibold'
                            : 'text-[#6a6a6a] hover:text-[#222222]'
                        }`}
                      >
                        <ThumbsUp
                          className={`w-3.5 h-3.5 transition-colors ${
                            hasLiked ? 'fill-[#ff385c] text-[#ff385c]' : ''
                          }`}
                        />
                        <span>{c.cant_likes} {c.cant_likes === 1 ? 'like' : 'likes'}</span>
                      </button>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
