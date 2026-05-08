import { useState, useCallback } from 'react';

export interface BadgeNotification {
    id: string;
    message: string;
    variant: 'success' | 'error' | 'default' | 'secondary' | 'outline' | 'destructive';
    duration?: number;
}

export const useBadgeNotification = () => {
    const [notification, setNotification] = useState<BadgeNotification | null>(null);

    const show = useCallback((message: string, variant: 'success' | 'error' | 'default' | 'secondary' | 'outline' | 'destructive' = 'default', duration: number = 3000) => {
        const id = `${Date.now()}`;
        const notif: BadgeNotification = {
            id,
            message,
            variant,
            duration,
        };

        setNotification(notif);

        if (duration && duration > 0) {
            setTimeout(() => {
                setNotification(null);
            }, duration);
        }
    }, []);

    const hide = useCallback(() => {
        setNotification(null);
    }, []);

    return { notification, show, hide };
};
