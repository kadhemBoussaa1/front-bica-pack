import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ExportPlanifieComponent } from './export-planifie.component';

const routes: Routes = [
  {
    path: '',
    component: ExportPlanifieComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ExportsPlanifiesRoutingModule {}