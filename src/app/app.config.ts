import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { withRouterConfig, provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { HomeModule } from '../modules/home.module';
import { TankModule } from './tank/tank.module';

export const appConfig: ApplicationConfig = {
    providers: [
        importProvidersFrom(BrowserModule, TankModule, HomeModule),
        provideHttpClient(withInterceptorsFromDi()),
        provideRouter(
            [],
            withRouterConfig({ canceledNavigationResolution: 'computed' }),
        ),
        provideAnimations(),
    ],
};
