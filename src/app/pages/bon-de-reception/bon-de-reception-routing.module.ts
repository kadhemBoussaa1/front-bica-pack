import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BonDeReceptionComponent } from './bon-de-reception.component';
import { BonDeReceptionDetailsComponent } from './bon-de-reception-details/bon-de-reception-details.component';

const routes: Routes = [
  {
    path: '',
    component: BonDeReceptionComponent
  },
  {
    path: ':id',
    component: BonDeReceptionDetailsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BonDeReceptionRoutingModule { }

