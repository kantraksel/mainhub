import { Stack, Typography } from '@mui/material';
import { getMetaObject, getMetaValue } from '../shared/MetaDOM';
import WorkSpace from '../shared/WorkSpace';
import { PaperModal } from '../shared/Modals';
import LogoName from '../shared/LogoName';
import LinkButton from '../shared/LinkButton';

function MainModal() {
    const signoutUrl = `${import.meta.env.BASE_URL}logout`;
    const dashboardUrl = `${import.meta.env.BASE_URL}dashboard/`;

    return (
        <PaperModal width={380}>
            <Stack useFlexGap spacing={1} sx={{ alignItems: 'center' }}>
                <LogoName />
                <Typography color="textPrimary">
                    Welcome, {getMetaValue('profileName')}
                </Typography>
            </Stack>
            <Stack sx={{ alignItems: 'center' }}>
                <Stack direction='row' useFlexGap spacing={2} sx={{ alignItems: 'center' }}>
                    <LinkButton to={dashboardUrl}>
                        Dashboard
                    </LinkButton>
                    <LinkButton to={signoutUrl} reloadDocument color="error">
                        Sign out
                    </LinkButton>
                </Stack>
            </Stack>
        </PaperModal>
    );
}

interface Service {
    name: string,
    url: string,
}

function ServiceModal({ service }: { service: Service}) {
    const signoutUrl = `${import.meta.env.BASE_URL}logout`;
    const dashboardUrl = `${import.meta.env.BASE_URL}dashboard/`;

    return (
        <PaperModal width={380}>
            <Stack useFlexGap spacing={1} sx={{ alignItems: 'center' }}>
                <LogoName />
                <Stack sx={{ alignItems: 'center' }}>
                    <Typography color="textPrimary">
                        Welcome, {getMetaValue('profileName')}
                    </Typography>
                    <Typography color="textPrimary">
                        You've been signed out
                    </Typography>
                    <Typography color="textPrimary">
                        in {service.name}
                    </Typography>
                </Stack>
            </Stack>
            <Stack sx={{ alignItems: 'center' }}>
                <Stack direction='row' useFlexGap spacing={2} sx={{ alignItems: 'center' }}>
                    <LinkButton to={service.url} reloadDocument>
                        Sign in
                    </LinkButton>
                    <LinkButton to={dashboardUrl}>
                        Dashboard
                    </LinkButton>
                    <LinkButton to={signoutUrl} reloadDocument color="error">
                        Sign out
                    </LinkButton>
                </Stack>
            </Stack>
        </PaperModal>
    );
}

export function Component() {
    const service = getMetaObject<Service>('service');
    if (service) {
        return (
            <WorkSpace>
                <ServiceModal service={service} />
            </WorkSpace>
        );
    }

    return (
        <WorkSpace>
            <MainModal />
        </WorkSpace>
    );
}
