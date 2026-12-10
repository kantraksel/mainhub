import { Box, Paper, Stack, Typography } from "@mui/material";
import { type ErrorResponse } from "react-router";

function ErrorDisplay({ title, description, showImage }: { title: string, description: string, showImage?: boolean }) {
    let image;
    if (showImage) {
        image = (
            <Box sx={{ minHeight: 0, display: 'flex', justifyContent: 'center' }}>
                <a style={{ display: 'flex', maxHeight: '100%' }} href='https://commons.wikimedia.org/wiki/File:1970_Fiat_500_L_--_2011_DC_1.jpg'>
                    <img src='https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/1970_Fiat_500_L_--_2011_DC_1.jpg/1280px-1970_Fiat_500_L_--_2011_DC_1.jpg' />
                </a>
            </Box>
        );
    }

    return (
        <Stack useFlexGap spacing={1} sx={{ height: 'stretch', margin: 1 }}>
            <Paper elevation={4} sx={{ display: 'flex', justifyContent: 'center', padding: 1 }}>
                <Stack useFlexGap spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant='h3'>{title}</Typography>
                    <Typography>{description}</Typography>
                </Stack>
            </Paper>
            {image}
        </Stack>
    );
}

export default function ErrorPage({ error }: { error?: ErrorResponse }) {
    if (!error) {
        const title = 'Something went wrong';
        const description = 'Please reload or navigate back to main page';
        return <ErrorDisplay title={title} description={description} />
    }

    let title;
    const description = `${error.status} ${error.statusText}`;
    let showImage = false;

    switch (error.status) {
        case 401: {
            title = 'You have insufficient permissions to view this page';
            break;
        }

        case 403: {
            title = 'You have to sign in to view this page';
            break;
        }

        case 404: {
            title = 'This page does not exist';
            break;
        }

        case 429: {
            title = 'This page is currently unavailable';
            break;
        }

        default: {
            title = 'Something went wrong';
            showImage = true;
            break;
        }
    }
    return <ErrorDisplay title={title} description={description} showImage={showImage} />
}
