import { Stack, Typography, useTheme } from "@mui/material";
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';

export default function LogoName() {
    const theme = useTheme();

    return (
        <Stack direction='row' useFlexGap spacing={1} sx={{ alignItems: 'center' }}>
            <AssignmentIndIcon sx={{ fontSize: `calc(${theme.typography.h5.fontSize} + 0.5rem)` }} />
            <Typography color="textPrimary" variant="h5">
                MainHub
            </Typography>
        </Stack>
    );
}