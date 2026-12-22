import React from 'react';
import {render,screen,waitFor,fireEvent} from '@testing-library/react';
import LiveSentinel from './LiveSentinel';
import {saveSentinel} from '../guardian/store';
jest.mock('../guardian/store',()=>({saveSentinel:jest.fn()}));
const started=Date.parse('2026-12-22T15:00:00+05:30');
test('offline Guardian uses cached advisories, retains unknown risk and restores the saved assessment',async()=>{
 saveSentinel.mockResolvedValue(true);
 const session={id:'local-test',fort:'sudhagad',name:'Sudhagad',status:'Active',segment:1,started,metres:0};
 const props={session,fort:{_id:'sudhagad',name:'Sudhagad Fort'},active:true,online:false,now:started,points:[],
   pack:{advisoryStatus:'stale',advisories:[{level:'Caution',description:'Loose stone'}]}};
 const view=render(<LiveSentinel {...props}/>);
 expect(screen.getByRole('heading',{name:'Risk undetermined'})).toBeTruthy();
 expect(screen.getByText('Caution / Loose stone',{exact:true})).toBeTruthy();
 fireEvent.click(screen.getByLabelText('Announce advisory changes'));
 await waitFor(()=>expect(saveSentinel.mock.calls.at(-1)[2].settings.enabled).toBe(true));
 const stored=saveSentinel.mock.calls.at(-1)[2];
 expect(stored.entries[0].confidence).toBe('Limited inputs');
 expect(stored.current.sources.weather.at).toBeNull();
 view.unmount();
 render(<LiveSentinel {...props} active={false} session={{...session,status:'Paused',sentinelLive:stored}}/>);
 expect(screen.getByText('Risk timeline (1)')).toBeTruthy();
 expect(screen.queryByText(/SIMULATION/)).toBeNull();
});
