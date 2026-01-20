import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';

// PrimeNG Modules
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CalendarModule } from 'primeng/calendar';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { CardModule } from 'primeng/card';
import { DropdownModule } from 'primeng/dropdown';
import { FileUploadModule } from 'primeng/fileupload';
import { AutoCompleteModule } from 'primeng/autocomplete';

// Services
import { MessageService } from 'primeng/api';
import { ConfirmationService } from 'primeng/api';

// Component & Routing
import { BonDeCommandeGlueComponent } from './bon-de-commande-glue.component';
import { BonDeCommandeGlueRoutingModule } from './bon-de-commande-glue-routing.module';
import { BonDeCommandeGlueDetailsComponent } from './bon-de-commande-glue-details/bon-de-commande-glue-details.component';
import { BonDeCommandeModule } from '../bon-de-commande/bon-de-commande.module';

@NgModule({
  declarations: [
    BonDeCommandeGlueComponent,
    BonDeCommandeGlueDetailsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
    BonDeCommandeGlueRoutingModule,
    TableModule,
    ToastModule,
    ToolbarModule,
    ButtonModule,
    RippleModule,
    InputTextModule,
    InputTextareaModule,
    InputNumberModule,
    DialogModule,
    ConfirmDialogModule,
    CalendarModule,
    TooltipModule,
    TagModule,
    DividerModule,
    CardModule,
    DropdownModule,
    FileUploadModule,
    AutoCompleteModule,
    BonDeCommandeModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ]
})
export class BonDeCommandeGlueModule { }
