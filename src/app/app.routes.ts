import { Routes } from '@angular/router';

import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';

import { LoginComponent } from './features/auth/login/login.component';
import { EmailActionComponent } from './features/auth/login/email-action.component';

import { authGuard, signedOutGuard } from './core/guards/auth.guard';
import { features } from './features-config';

const hub = () => import('./features/hub/hub').then((m) => m.Hub);
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home').then((m) => m.Home),
  },
  {
    path:'demo',
    loadComponent:()=>import('./features/chats/chats.component').then(m=>m.ChatsComponent),
    data:{demo:true},
    children:[
      {path:'studio',loadComponent:()=>import('./features/studio/studio').then(m=>m.Studio),data:{demo:true}},
      {path:'space',loadComponent:()=>import('./features/review/preview').then(m=>m.PreviewSpaceComponent)},
      {path:'shield',loadComponent:()=>import('./features/review/preview').then(m=>m.PreviewShieldComponent)},
      {path:'find',pathMatch:'full',redirectTo:'/demo?feature=find'},
      {path:'focus',pathMatch:'full',redirectTo:'/demo?feature=focus'},
    ],
  },
  {path:'u/:uid',pathMatch:'full',redirectTo:'app/user/:uid'},
  {
    path:'app',canActivate:[authGuard],canActivateChild:[authGuard],
    loadComponent:()=>import('./features/chats/chats.component').then(m=>m.ChatsComponent),
    children:[
      {path:'',pathMatch:'full',redirectTo:'chats'},
      {path:'chats',children:[]},
      {path:'studio',loadComponent:()=>import('./features/studio/studio').then(m=>m.Studio)},
      {path:'space',loadComponent:()=>import('./features/space/space').then(m=>m.Space)},
      {path:'group/:id',pathMatch:'full',redirectTo:({params})=>params['id']==='create'?'/app/new-group':'/app/chats?room='+encodeURIComponent(params['id'])+'&kind=rooms'},
      {path:'chat/:id',pathMatch:'full',redirectTo:({params})=>'/app/chats?room='+encodeURIComponent(params['id'])+'&kind=chats'},
      ...['user/:uid','create-room','new-group','group/:id/info','group/:id/add-members','users','profile','settings','contact','about','faq'].map(path=>({path,loadComponent:hub})),
    ],
  },
  /* ========================
     AUTH ROUTES (PUBLIC)
  ======================== */
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      ...(features.authenticatedReview
        ? ['action','auth/action','register','forgot-password'].map(path=>({path,loadComponent:()=>import('./features/review/preview').then(m=>m.PreviewAuthComponent)}))
        : [
          {path:'action',component:EmailActionComponent},
          {path:'auth/action',component:EmailActionComponent},
          {path:'register',canActivate:[signedOutGuard],component:LoginComponent},
          {path:'forgot-password',component:LoginComponent},
        ]),

      { path: 'login', canActivate: [signedOutGuard], component: LoginComponent },
    ],
  },

  { path: '**', loadComponent: () => import('./features/unavailable').then((m) => m.Unavailable) },
];
