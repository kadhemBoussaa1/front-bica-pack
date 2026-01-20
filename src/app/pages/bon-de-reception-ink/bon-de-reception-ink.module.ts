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

// Services
import { MessageService } from 'primeng/api';
import { ConfirmationService } from 'primeng/api';

// Component & Routing
import { BonDeReceptionInkComponent } from './bon-de-reception-ink.component';
import { BonDeReceptionInkRoutingModule } from './bon-de-reception-ink-routing.module';
import { BonDeReceptionInkDetailsComponent } from './bon-de-reception-ink-details/bon-de-reception-ink-details.component';
import { BonDeCommandeModule } from '../bon-de-commande/bon-de-commande.module';
import { DividerModule } from 'primeng/divider';

@NgModule({
  declarations: [
    BonDeReceptionInkComponent,
    BonDeReceptionInkDetailsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
    BonDeReceptionInkRoutingModule,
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
    DividerModule,
    BonDeCommandeModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ]
})
export class BonDeReceptionInkModule { }
