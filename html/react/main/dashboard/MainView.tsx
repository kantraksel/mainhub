import { Box, Stack } from "@mui/material";
import Header from "./Elements/Header";

export default function MainView() {
    return (
        <Stack useFlexGap spacing={4}>
            <Header>Welcome to the MainHub</Header>
            <Box sx={{ textAlign: 'justify' }}>
                You have been granted access to the sign-in hub, "The Vanishing Point" of our services.
                <br />
                <br />
                Feel free to explore :)
            </Box>
        </Stack>
    );
}
