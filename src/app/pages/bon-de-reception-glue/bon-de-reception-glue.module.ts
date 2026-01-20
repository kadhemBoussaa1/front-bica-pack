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
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';

// Services
import { MessageService } from 'primeng/api';
import { ConfirmationService } from 'primeng/api';

// Component & Routing
import { BonDeReceptionGlueComponent } from './bon-de-reception-glue.component';
import { BonDeReceptionGlueDetailsComponent } from './bon-de-reception-glue-details/bon-de-reception-glue-details.component';
import { BonDeReceptionGlueRoutingModule } from './bon-de-reception-glue-routing.module';
import { BonDeCommandeModule } from '../bon-de-commande/bon-de-commande.module';

@NgModule({
  declarations: [
    BonDeReceptionGlueComponent,
    BonDeReceptionGlueDetailsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
    BonDeReceptionGlueRoutingModule,
    BonDeCommandeModule,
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
    CardModule,
    DividerModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ]
})
export class BonDeReceptionGlueModule { }