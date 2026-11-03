import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PipelineStage {
  id: string;
  pipeline_id: string;
  name: string;
  order: number;
  probability: number;
  color: string;
  is_won: boolean;
  is_lost: boolean;
}

export interface Pipeline {
  id: string;
  name: string;
  code: string;
  is_default: boolean;
  status: string;
  stages: PipelineStage[];
}

@Injectable({
  providedIn: 'root'
})
export class PipelineService {
  private http = inject(HttpClient);
  private readonly apiUrl = '/api/v1/crm/pipelines';

  getPipelines(): Observable<{ data: Pipeline[] }> {
    return this.http.get<{ data: Pipeline[] }>(this.apiUrl);
  }
}
