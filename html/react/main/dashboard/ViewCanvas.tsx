import { Box, List, ListItem, ListItemButton, ListItemText, Typography } from "@mui/material";
import MainView from "./MainView";
import DetailsView from "./DetailsView";
import SettingsView from "./SettingsView";
import { Link, useLocation, useParams } from "react-router";

export type View = 'welcome' | 'account' | 'settings' | 'logout';

interface ViewInfo {
    name: View;
    display: string;
}

function createRelativePath(location: string, target: string, current: string) {
    const parts = location.split('/').filter(value => value.length > 0);
    const part = parts.pop() ?? '';
    if (part !== current) {
        parts.push(part);
    }
    return [ '', ...parts, target ].join('/');
}

export function ViewList(props: { view: View }) {
    const params = useParams();
    const location = useLocation();

    const views: ViewInfo[] = [
        { name: 'welcome', display: "Welcome" },
        { name: 'account', display: "Account" },
        //{ name: 'settings', display: "Settings" },
    ];

    const viewList = views.map(view => {
        const url = createRelativePath(location.pathname, view.name, params['tab'] ?? '');
        return (
            <ListItem key={view.name} disablePadding>
                <Link to={url} style={{ width: '100%', height: '100%', color: 'inherit', textDecoration: 'none' }}>
                    <ListItemButton selected={props.view === view.name}>
                        <ListItemText primary={view.display} />
                    </ListItemButton>
                </Link>
            </ListItem>
        );
    });

    return (
        <Box sx={{ minWidth: '125px' }}>
            <List>
                {viewList}
                <ListItem key='logout' disablePadding>
                    <ListItemButton selected={props.view === 'logout'} href={`${import.meta.env.BASE_URL}logout`}>
                        <ListItemText disableTypography>
                            <Typography color='error'>Sign out</Typography>
                        </ListItemText>
                    </ListItemButton>
                </ListItem>
            </List>
        </Box>
    );
}

export default function ViewCanvas(props: { view: View }) {
    if (props.view === 'welcome') {
        return <MainView />;
    } else if (props.view === 'account') {
        return <DetailsView />;
    } else if (props.view === 'settings') {
        return <SettingsView />;
    }
}
