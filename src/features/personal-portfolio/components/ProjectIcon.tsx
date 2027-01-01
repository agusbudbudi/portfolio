import React from 'react';
import { BarChart3, Briefcase, Camera, FlaskConical, Receipt } from 'lucide-react';

// Icon for a personal-portfolio project, picked by the legacy Unicons name
// stored in the project data (`uil-flask`, `uil-graph-bar`, ...). Unknown
// names render nothing.
const ProjectIcon: React.FC<{ icon: string; size: number }> = ({ icon, size }) => (
  <>
    {icon === 'uil-flask' && <FlaskConical size={size} />}
    {icon === 'uil-graph-bar' && <BarChart3 size={size} />}
    {icon === 'uil-bill' && <Receipt size={size} />}
    {icon === 'uil-briefcase-alt' && <Briefcase size={size} />}
    {icon === 'uil-camera-rps' && <Camera size={size} />}
  </>
);

export default ProjectIcon;
