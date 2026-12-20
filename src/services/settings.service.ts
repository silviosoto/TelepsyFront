import { API_CONFIG } from "@/config";

export interface SocialLinks {
    whatsAppUrl: string;
    instagramUrl: string;
    facebookUrl: string;
    twitterUrl: string;
    linkedInUrl: string;
    tikTokUrl: string;
    youTubeUrl: string;
}

export const EMPTY_SOCIAL_LINKS: SocialLinks = {
    whatsAppUrl: "",
    instagramUrl: "",
    facebookUrl: "",
    twitterUrl: "",
    linkedInUrl: "",
    tikTokUrl: "",
    youTubeUrl: "",
};

export function normalizeSocialLinks(data?: Partial<SocialLinks> | null): SocialLinks {
    return {
        whatsAppUrl: data?.whatsAppUrl?.trim() ?? "",
        instagramUrl: data?.instagramUrl?.trim() ?? "",
        facebookUrl: data?.facebookUrl?.trim() ?? "",
        twitterUrl: data?.twitterUrl?.trim() ?? "",
        linkedInUrl: data?.linkedInUrl?.trim() ?? "",
        tikTokUrl: data?.tikTokUrl?.trim() ?? "",
        youTubeUrl: data?.youTubeUrl?.trim() ?? "",
    };
}

export function isSafeHttpUrl(url?: string | null): boolean {
    if (!url || !url.trim()) {
        return false;
    }

    try {
        const parsed = new URL(url.trim());
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

export const SOCIAL_LINKS_UPDATED_EVENT = "telepsy:social-links-updated";

export function notifySocialLinksUpdated(links: SocialLinks) {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent<SocialLinks>(SOCIAL_LINKS_UPDATED_EVENT, { detail: links }));
    }
}

export const settingsService = {
    async getSocialLinks(): Promise<SocialLinks> {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/Settings/social-links?_t=${Date.now()}`, {
                method: "GET",
                headers: {
                    Accept: "application/json",
                },
                cache: "no-store",
            });

            if (!response.ok) {
                return { ...EMPTY_SOCIAL_LINKS };
            }

            const data = await response.json();
            return normalizeSocialLinks(data);
        } catch {
            return { ...EMPTY_SOCIAL_LINKS };
        }
    },
};
