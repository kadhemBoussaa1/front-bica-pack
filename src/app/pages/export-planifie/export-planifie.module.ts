import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';

import { ExportPlanifieComponent } from './export-planifie.component';
import { ExportsPlanifiesRoutingModule } from './export-planifie-routing.module';

@NgModule({
  declarations: [
    ExportPlanifieComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ToastModule,
    TableModule,
    ButtonModule,
    ExportsPlanifiesRoutingModule
  ]
})
export class ExportsPlanifiesModule { }