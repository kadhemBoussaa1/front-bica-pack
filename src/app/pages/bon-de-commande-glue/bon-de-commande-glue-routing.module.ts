import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BonDeCommandeGlueComponent } from './bon-de-commande-glue.component';
import { BonDeCommandeGlueDetailsComponent } from './bon-de-commande-glue-details/bon-de-commande-glue-details.component';

const routes: Routes = [
  {
    path: '',
    component: BonDeCommandeGlueComponent
  },
  {
    path: ':id',
    component: BonDeCommandeGlueDetailsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BonDeCommandeGlueRoutingModule { }
