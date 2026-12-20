"use client";

import { useCallback, useEffect, useState } from "react";
import {
    EMPTY_SOCIAL_LINKS,
    settingsService,
    SOCIAL_LINKS_UPDATED_EVENT,
    SocialLinks,
} from "@/services/settings.service";

let cachedSocialLinks: SocialLinks | null = null;
let inflightRequest: Promise<SocialLinks> | null = null;

async function fetchSocialLinksShared(forceRefresh = false): Promise<SocialLinks> {
    if (!forceRefresh && cachedSocialLinks) {
        return cachedSocialLinks;
    }

    if (!forceRefresh && inflightRequest) {
        return inflightRequest;
    }

    inflightRequest = settingsService
        .getSocialLinks()
        .then((links) => {
            cachedSocialLinks = links;
            return links;
        })
        .finally(() => {
            inflightRequest = null;
        });

    return inflightRequest;
}

export function useSocialLinks() {
    const [socialLinks, setSocialLinks] = useState<SocialLinks>(
        () => cachedSocialLinks ?? EMPTY_SOCIAL_LINKS
    );
    const [isLoading, setIsLoading] = useState<boolean>(!cachedSocialLinks);

    const refresh = useCallback(async () => {
        setIsLoading(true);
        try {
            const links = await fetchSocialLinksShared(true);
            setSocialLinks(links);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;

        fetchSocialLinksShared(false).then((links) => {
            if (active) {
                setSocialLinks(links);
                setIsLoading(false);
            }
        });

        const handleUpdated = (event: Event) => {
            const customEvent = event as CustomEvent<SocialLinks>;
            if (customEvent.detail) {
                cachedSocialLinks = customEvent.detail;
                setSocialLinks(customEvent.detail);
                setIsLoading(false);
            }
        };

        window.addEventListener(SOCIAL_LINKS_UPDATED_EVENT, handleUpdated);
        return () => {
            active = false;
            window.removeEventListener(SOCIAL_LINKS_UPDATED_EVENT, handleUpdated);
        };
    }, []);

    return { socialLinks, isLoading, refresh };
}
