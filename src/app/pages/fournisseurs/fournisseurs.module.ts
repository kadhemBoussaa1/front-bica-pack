import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FournisseursRoutingModule } from './fournisseurs-routing.module';
import { FournisseursComponent } from './fournisseurs.component';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { FileUploadModule } from 'primeng/fileupload';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { OrganizationChartModule } from 'primeng/organizationchart';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { RadioButtonModule } from 'primeng/radiobutton';
import { RatingModule } from 'primeng/rating';
import { RippleModule } from 'primeng/ripple';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';



// 👇 IMPORTANT: Ajouter les services
import { MessageService, ConfirmationService } from 'primeng/api';


import { TranslateModule } from '@ngx-translate/core';

@NgModule({
  declarations: [ ],
  imports: [
    CommonModule,
    FournisseursRoutingModule,
    CalendarModule,
    TableModule,

    DialogModule,
    RippleModule,
    ButtonModule,
    ToastModule,
    ToolbarModule,
    ConfirmDialogModule,
    InputTextModule,
    InputTextareaModule,
    ProgressSpinnerModule,
    FileUploadModule,
    DropdownModule,
    TagModule,
    RadioButtonModule,
    RatingModule,
    InputTextModule,
    FormsModule,
    InputNumberModule,
    OrganizationChartModule,
TranslateModule
  ],
    providers: [MessageService, ConfirmationService]

 
})
export class FournisseursModule { }
