import { Link, Stack, Typography } from "@mui/material";
import Header from "./Elements/Header";

export default function SettingsView() {
    return (
        <Stack spacing={3} sx={{ flex: '1 1' }}>
            <Stack spacing={1}>
                <Header>Account</Header>
                <Typography>Change Name</Typography>
                <Typography>Request Account Deletion</Typography>
            </Stack>

            <Stack spacing={1}>
                <Header>Agreements</Header>
                <Stack direction='row' sx={{ justifyContent: 'space-between' }}>
                    <Link href='/tos' underline="hover" rel="noreferrer">Terms of Service</Link>
                    <Link href='/pp' underline="hover" rel="noreferrer">Privacy Policy</Link>
                </Stack>
                <Typography sx={{ textAlign: 'center' }}>Accepted on: August 17th 2007</Typography>
            </Stack>
        </Stack>
    );
}
