import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fieldErrors, type FieldErrors } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

/** Mutation that refreshes owner data, shows a toast and exposes 422 field errors. */
export function useOwnerMutation<TVars>(fn: (vars: TVars) => Promise<unknown>, successMessage?: string, onDone?: () => void) {
    const client = useQueryClient();
    const toast = useToast();
    const [errors, setErrors] = useState<FieldErrors>({});

    const mutation = useMutation({
        mutationFn: fn,
        onSuccess: () => {
            setErrors({});
            client.invalidateQueries({ queryKey: ['owner'] });
            if (successMessage) toast(successMessage);
            onDone?.();
        },
        onError: (error) => setErrors(fieldErrors(error)),
    });

    return { ...mutation, errors, clearErrors: () => setErrors({}) };
}
