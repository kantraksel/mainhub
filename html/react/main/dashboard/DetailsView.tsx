import { useContext, type ReactNode } from "react";
import { Box, Divider, Link, Skeleton, Stack, Typography } from "@mui/material";
import { ProfileContext } from "../shared/ProfileContext";
import Header from "./Elements/Header";

function EdgePair({ children }: { children?: ReactNode}) {
    const style = {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
    };
    return <Box sx={style}>{children}</Box>
}

export default function DetailsView() {
    const profile = useContext(ProfileContext);

    let profileName;
    let profileDiscordId;
    const serviceList = [];

    if (profile) {
        profileName = profile.name;
        profileDiscordId = profile.eid;

        let firstElement: ReactNode;
        profile.services.forEach((value, index) => {
            const element = <Link href={value.link} underline="hover" rel="noreferrer">{value.name}</Link>;
            if (!firstElement) {
                firstElement = element;
            } else {
                serviceList.push(
                    <EdgePair key={index}>
                        {firstElement}
                        {element}
                    </EdgePair>
                );
                firstElement = null;
            }
        });
    } else {
        const skeleton = <Skeleton sx={{ width: '9rem' }} />;

        profileName = skeleton;
        profileDiscordId = skeleton;

        for (let i = 0; i < 1; ++i) {
            serviceList.push(
                <EdgePair key={i}>
                    {skeleton}
                    {skeleton}
                </EdgePair>
            );
        }
    }

    return (
        <Stack spacing={2} sx={{ flex: '1 1' }}>
            <Header>Account</Header>
            <Stack sx={{ flex: '1 1' }}>
                <EdgePair>
                    <Typography>Name:</Typography>
                    <Typography>{profileName}</Typography>
                </EdgePair>
                <EdgePair>
                    <Typography>Discord Id:</Typography>
                    <Typography>{profileDiscordId}</Typography>
                </EdgePair>
            </Stack>

            <Divider />

            <Header>Connected Services</Header>
            <Stack sx={{ flex: '1 1' }}>
                {serviceList}
            </Stack>
        </Stack>
    );
}
