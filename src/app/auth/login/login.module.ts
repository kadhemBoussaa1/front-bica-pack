import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoginRoutingModule } from './login-routing.module';
import { LoginComponent } from './login.component';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { FormsModule } from '@angular/forms';
import { PasswordModule } from 'primeng/password';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { ProgressSpinnerModule } from 'primeng/progressspinner';


import { TranslateModule } from '@ngx-translate/core'; // ✅ AJOUTER
import { LanguageSwitcherModule } from 'src/app/shared/components/language-switcher/language-switcher.module';


@NgModule({
    imports: [
        CommonModule,
        LoginRoutingModule,
        ButtonModule,
        ProgressSpinnerModule, 
        CheckboxModule,
        ToastModule, 
        InputTextModule,
        FormsModule,
        PasswordModule,
             TranslateModule.forChild(), // ✅ AJOUTER
             LanguageSwitcherModule,

    ],
    declarations: [LoginComponent ]
})
export class LoginModule { }
