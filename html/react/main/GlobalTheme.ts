import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
    interface Palette {
        discord: Palette['primary'];
    }

    interface PaletteOptions {
        discord?: Palette['primary'];
    }
}

declare module '@mui/material/Button' {
    interface ButtonPropsColorOverrides {
        discord: true;
    }
}

//https://zenoo.github.io/mui-theme-creator/
let GlobalTheme = createTheme({
    palette: {
        mode: 'dark',
        primary: {
            //main: '#3f51b5',
            //main: '#5865f2',
            main: '#5890F2',
        },
        secondary: {
            main: '#f50057',
        },
    },
});
GlobalTheme = createTheme(GlobalTheme, {
    palette: {
        discord: GlobalTheme.palette.augmentColor({
            color: {
                main: '#5865f2',
            },
            name: 'discord',
        }),
    },
})

export default GlobalTheme;
