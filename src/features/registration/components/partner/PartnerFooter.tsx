import FormFooter from '@/features/registration/components/FormFooter';

interface PartnerFooterProps {
    onContinue: () => void;
    continueLabel?: string;
}

export default function PartnerFooter({ onContinue, continueLabel = 'Next step' }: PartnerFooterProps) {
    return <FormFooter showBack={false} onNext={onContinue} nextLabel={continueLabel} />;
}