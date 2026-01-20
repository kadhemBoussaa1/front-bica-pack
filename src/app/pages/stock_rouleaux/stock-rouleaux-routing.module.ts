import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StockRouleauxComponent } from './stock-rouleaux.component';

const routes: Routes = [
  { path: '', component: StockRouleauxComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class StockRouleauxRoutingModule {}
