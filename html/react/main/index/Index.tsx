import { useState } from 'react';
import { Stack } from '@mui/material';
import DiscordIcon from './DiscordIcon';
import { getMetaValue } from '../shared/MetaDOM';
import WorkSpace from '../shared/WorkSpace';
import { PaperModal } from '../shared/Modals';
import LogoName from '../shared/LogoName';
import LinkButton from '../shared/LinkButton';
import AlertMessage from '../shared/AlertMessage';

function DiscordLoginButton({ loading, signinUrl, onClick }: { loading: boolean, signinUrl: string, onClick: () => void }) {
    const icon = loading ? <></> : <DiscordIcon />;
    return (
        <LinkButton to={signinUrl} reloadDocument startIcon={icon} color='discord' loading={loading} onClick={onClick}>
            Sign in with Discord
        </LinkButton>
    );
}

export function Component() {
    const [state, setState] = useState(0);

    const signinUrl = `${import.meta.env.BASE_URL}login`;
    function onSignIn() {
        setState(1);
    }

    const alert = state == 0 ? getMetaValue('authError') : null;

    return (
        <WorkSpace>
            <AlertMessage value={alert} />
            <PaperModal width={380}>
                <Stack sx={{ alignItems: 'center' }}>
                    <LogoName />
                </Stack>
                <Stack sx={{ alignItems: 'center' }}>
                    <DiscordLoginButton loading={state == 1} onClick={onSignIn} signinUrl={signinUrl} />
                </Stack>
            </PaperModal>
        </WorkSpace>
    );
}
