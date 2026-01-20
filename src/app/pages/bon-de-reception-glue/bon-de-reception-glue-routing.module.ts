import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BonDeReceptionGlueComponent } from './bon-de-reception-glue.component';
import { BonDeReceptionGlueDetailsComponent } from './bon-de-reception-glue-details/bon-de-reception-glue-details.component';

const routes: Routes = [
  {
    path: '',
    component: BonDeReceptionGlueComponent
  },
  {
    path: ':id',
    component: BonDeReceptionGlueDetailsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BonDeReceptionGlueRoutingModule { }
