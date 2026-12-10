import { useEffect, useState } from 'react';
import { Box, Divider } from '@mui/material';
import { type Profile, ProfileContext } from '../shared/ProfileContext';
import { httpGet } from '../shared/HttpApi';
import WorkSpace from '../shared/WorkSpace';
import ViewCanvas, { ViewList, type View } from './ViewCanvas';
import AlertMessage from '../shared/AlertMessage';
import { PaperBox } from '../shared/Modals';
import { useParams } from 'react-router';

function getStateFromParams(params: Record<string, string | undefined>): View {
    const value = params['tab'];
    switch (value) {
        case 'welcome':
        case 'account':
        /*case 'settings':*/ {
            return value;
        }

        default: {
            return 'welcome';
        }
    }
}

export function Component() {
    const params = useParams();
    const state = getStateFromParams(params);

    const [profile, setProfile] = useState<Profile | null>(null);
    const [pageError, setPageError] = useState<string | null>(null);

    useEffect(() => {
        const [promise, controller] = httpGet<Profile>(`${import.meta.env.BASE_URL}api/client/user`);
        
        promise.then((value) => {
            setProfile(value);
            setPageError(null);
        }).catch((err: unknown) => {
            const error = err as Error;
            console.error(`Failed to get user profile: ${error.message}`);
            setProfile(null);
            if (error.name === 'AbortError') {
                return;
            }
            setPageError('Your profile is not available at the moment. Please try again later');
        });

        return () => {
            controller.abort();
        };
    }, []);
    
    return (
        <ProfileContext.Provider value={profile}>
            <WorkSpace>
                <AlertMessage value={pageError} />
                <PaperBox width={600} height={400}>
                    <ViewList view={state} />
                    <Divider orientation='vertical' flexItem />
                    <Box sx={{ flex: '1 1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                        <ViewCanvas view={state} />
                    </Box>
                </PaperBox>
            </WorkSpace>
        </ProfileContext.Provider>
    );
}
