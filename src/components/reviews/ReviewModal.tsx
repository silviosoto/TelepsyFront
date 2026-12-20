"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, Star, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { PublicReview, reviewService } from "@/services/review.service";

interface ReviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    appointmentId: number;
    psychologistName: string;
    therapyName?: string;
    initialRating?: number;
    onSuccess?: (review: PublicReview) => void;
}

const RATING_LABELS: Record<number, string> = {
    1: "Muy insatisfecho",
    2: "Insatisfecho",
    3: "Buena experiencia",
    4: "Muy buena experiencia",
    5: "Excelente consulta",
};

const MAX_COMMENT_LENGTH = 1000;

export function ReviewModal({
    isOpen,
    onClose,
    appointmentId,
    psychologistName,
    therapyName,
    initialRating = 0,
    onSuccess,
}: ReviewModalProps) {
    const [rating, setRating] = useState<number>(initialRating);
    const [hoveredRating, setHoveredRating] = useState<number>(0);
    const [comment, setComment] = useState<string>("");
    const [isAnonymous, setIsAnonymous] = useState<boolean>(true);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setRating(initialRating);
            setHoveredRating(0);
            setComment("");
            setIsAnonymous(true);
            setValidationError(null);
        }
    }, [isOpen, appointmentId, initialRating]);

    const activeRating = hoveredRating || rating;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (rating < 1 || rating > 5) {
            setValidationError("Selecciona una puntuación entre 1 y 5 estrellas.");
            return;
        }

        const trimmedComment = comment.trim();
        if (trimmedComment.length > MAX_COMMENT_LENGTH) {
            setValidationError(`El comentario no puede superar los ${MAX_COMMENT_LENGTH} caracteres.`);
            return;
        }

        try {
            setIsSubmitting(true);
            setValidationError(null);

            const created = await reviewService.createReview({
                appointmentId,
                rating,
                comment: trimmedComment.length > 0 ? trimmedComment : null,
                isAnonymous,
            });

            toast.success("¡Gracias por compartir tu calificación!");
            onSuccess?.(created);
            onClose();
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "No se pudo guardar tu reseña. Inténtalo nuevamente.";
            setValidationError(message);
            toast.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isSubmitting && onClose()}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: 16 }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="review-modal-title"
                        className="relative z-10 w-full max-w-lg bg-white text-foreground rounded-[2rem] shadow-2xl border border-glass-border overflow-hidden"
                    >
                        <button
                            type="button"
                            onClick={() => !isSubmitting && onClose()}
                            aria-label="Cerrar ventana de reseña"
                            className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-secondary/10 hover:bg-secondary/20 text-foreground/60 hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <form onSubmit={handleSubmit} className="p-7 md:p-8 space-y-6">
                            <div className="pr-8">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider mb-3">
                                    <Star className="w-3.5 h-3.5 fill-current" />
                                    Calificar consulta
                                </span>
                                <h2 id="review-modal-title" className="text-2xl font-black text-foreground">
                                    ¿Cómo fue tu sesión con {psychologistName}?
                                </h2>
                                {therapyName && (
                                    <p className="text-sm text-foreground/50 font-medium mt-1">
                                        Servicio: {therapyName}
                                    </p>
                                )}
                            </div>

                            {/* Star Selector */}
                            <div className="bg-secondary/5 border border-glass-border rounded-2xl p-5 text-center space-y-3">
                                <p className="text-xs font-bold uppercase tracking-widest text-foreground/50">
                                    Puntuación general *
                                </p>
                                <div
                                    className="flex items-center justify-center gap-2"
                                    onMouseLeave={() => setHoveredRating(0)}
                                >
                                    {[1, 2, 3, 4, 5].map((starValue) => {
                                        const isActive = starValue <= activeRating;
                                        return (
                                            <button
                                                key={starValue}
                                                type="button"
                                                onClick={() => {
                                                    setRating(starValue);
                                                    setValidationError(null);
                                                }}
                                                onMouseEnter={() => setHoveredRating(starValue)}
                                                aria-label={`Calificar con ${starValue} ${starValue === 1 ? "estrella" : "estrellas"}`}
                                                aria-pressed={rating === starValue}
                                                className="p-1.5 rounded-xl transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
                                            >
                                                <Star
                                                    className={`w-9 h-9 transition-colors ${
                                                        isActive
                                                            ? "text-amber-400 fill-amber-400"
                                                            : "text-foreground/20 hover:text-amber-300"
                                                    }`}
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-sm font-bold text-primary min-h-[20px]">
                                    {activeRating > 0 ? RATING_LABELS[activeRating] : "Toca una estrella para puntuar"}
                                </p>
                            </div>

                            {/* Optional Comment */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label
                                        htmlFor="review-comment"
                                        className="text-xs font-bold uppercase tracking-wider text-foreground/60"
                                    >
                                        Comentario (opcional)
                                    </label>
                                    <span
                                        className={`text-xs font-medium ${
                                            comment.length > MAX_COMMENT_LENGTH
                                                ? "text-rose-500 font-bold"
                                                : "text-foreground/40"
                                        }`}
                                    >
                                        {comment.length}/{MAX_COMMENT_LENGTH}
                                    </span>
                                </div>
                                <textarea
                                    id="review-comment"
                                    rows={4}
                                    maxLength={MAX_COMMENT_LENGTH}
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="Cuéntale a otros pacientes cómo te sentiste, la puntualidad o el acompañamiento recibido..."
                                    className="w-full rounded-2xl border border-glass-border bg-secondary/5 px-4 py-3 text-sm text-foreground placeholder:text-foreground/35 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 resize-none"
                                />
                            </div>

                            {/* Privacy Preference */}
                            <div className="space-y-2.5">
                                <p className="text-xs font-bold uppercase tracking-wider text-foreground/60">
                                    Privacidad de tu reseña
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsAnonymous(true)}
                                        className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                            isAnonymous
                                                ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                                                : "border-glass-border bg-white hover:bg-secondary/5"
                                        }`}
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                            <ShieldCheck className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-foreground">Anónimo (Recomendado)</p>
                                            <p className="text-[11px] text-foreground/50 mt-0.5">
                                                Aparecerá como &ldquo;Paciente Verificado&rdquo;
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setIsAnonymous(false)}
                                        className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                            !isAnonymous
                                                ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                                                : "border-glass-border bg-white hover:bg-secondary/5"
                                        }`}
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-secondary/15 text-foreground/70 flex items-center justify-center shrink-0 mt-0.5">
                                            <UserCheck className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-foreground">Mostrar mis iniciales</p>
                                            <p className="text-[11px] text-foreground/50 mt-0.5">
                                                Solo tus iniciales (ej. C. R.)
                                            </p>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {validationError && (
                                <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-4 py-3 text-xs font-semibold text-rose-600">
                                    {validationError}
                                </div>
                            )}

                            <div className="flex items-center gap-3 pt-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={onClose}
                                    disabled={isSubmitting}
                                    className="flex-1 rounded-2xl h-12"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    isLoading={isSubmitting}
                                    disabled={rating < 1 || isSubmitting}
                                    className="flex-1 rounded-2xl h-12 shadow-lg shadow-primary/20"
                                >
                                    Enviar reseña
                                </Button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

