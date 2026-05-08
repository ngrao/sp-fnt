import React from 'react';
import { Badge } from '@/shared/ui/badge';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

interface BadgeNotificationDisplayProps {
    message: string;
    variant: 'success' | 'error' | 'default' | 'secondary' | 'outline' | 'destructive';
    onDismiss?: () => void;
}

export const BadgeNotificationDisplay: React.FC<BadgeNotificationDisplayProps> = ({
    message,
    variant,
    onDismiss,
}) => {
    const getIcon = () => {
        switch (variant) {
            case 'success':
                return '✓';
            case 'error':
            case 'destructive':
                return '✕';
            default:
                return 'ℹ';
        }
    };

    const getBadgeClassName = () => {
        switch (variant) {
            case 'success':
                return 'bg-green-500 text-white text-base py-2 px-4 shadow-lg';
            case 'error':
            case 'destructive':
                return 'bg-red-500 text-white text-base py-2 px-4 shadow-lg';
            default:
                return 'bg-blue-500 text-white text-base py-2 px-4 shadow-lg';
        }
    };

    return (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5">
            <Badge className={getBadgeClassName()}>
                {getIcon()} {message}
            </Badge>
        </div>
    );
};
