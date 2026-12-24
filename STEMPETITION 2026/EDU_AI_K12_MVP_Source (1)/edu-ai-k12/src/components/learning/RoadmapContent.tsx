import { createElement, useState, type ReactNode } from 'react';
import { RichMathText } from '../common/RichMathText';
import { QuizDiagram } from '../assistant/QuizDiagram';
import { TriangleSideRolesWidget, PythagoreAreaControls, PythagoreAreaDissection } from './RoadmapWidgets';
import type { RoadmapNode } from './roadmapTypes';

// Templates are data. Keep the DOM renderer restricted to display elements and
// explicitly recognized interactive education widgets.
const tags = new Set([
  'div','span','p','strong','b','em','i','h3','h4','h5','ul','ol','li','br','hr',
  'figure','figcaption','table','thead','tbody','tr','th','td','details','summary',
  'a','img','svg','g','path','circle','polygon','rect','line','text','polyline',
]);
const attributes: Record<string,string> = {
  class:'className', alt:'alt', role:'role', loading:'loading', decoding:'decoding',
  width:'width', height:'height', xmlns:'xmlns', viewbox:'viewBox',
  preserveaspectratio:'preserveAspectRatio', x:'x', y:'y', x1:'x1', y1:'y1', x2:'x2', y2:'y2',
  cx:'cx', cy:'cy', r:'r', rx:'rx', ry:'ry', d:'d', points:'points', fill:'fill', stroke:'stroke',
  transform:'transform', 'stroke-width':'strokeWidth','stroke-linecap':'strokeLinecap',
  'stroke-linejoin':'strokeLinejoin','stroke-dasharray':'strokeDasharray',
  'font-size':'fontSize','font-weight':'fontWeight','text-anchor':'textAnchor',
  'dominant-baseline':'dominantBaseline','paint-order':'paintOrder',
  'aria-label':'aria-label','aria-hidden':'aria-hidden',
};

function displayProps(tag:string, source:Record<string,string|null> = {}) {
  const props:Record<string,string> = {};
  for (const [name,value] of Object.entries(source)) {
    if (value !== null && Object.hasOwn(attributes,name)) props[attributes[name]] = value;
  }
  if (tag==='a' && typeof source.href==='string' && /^https:\/\//i.test(source.href)) {
    props.href=source.href;
    props.target='_blank';
    props.rel='noopener noreferrer';
  }
  if (tag==='img' && typeof source.src==='string' && /^\/assets\/[\w./-]+$/.test(source.src) && !source.src.includes('..')) {
    props.src=source.src;
  }
  return props;
}

export function RoadmapContent({nodes}:{nodes:RoadmapNode[]}) {
  const [a,setA]=useState(3);
  const [b,setB]=useState(4);

  function render(node:RoadmapNode, key:number):ReactNode {
    if (typeof node==='string') return node;
    if ('widget' in node) {
      if (node.widget==='triangle-side-roles') return <TriangleSideRolesWidget key={key}/>;
      if (node.widget==='pythagore-area-controls') return <PythagoreAreaControls key={key} a={a} b={b} setA={setA} setB={setB}/>;
      if (node.widget==='pythagore-area-dissection') return <PythagoreAreaDissection key={key} a={a} b={b}/>;
      return null;
    }
    if ('kind' in node) {
      if (node.kind==='rich_text') return <p key={key}><RichMathText text={node.text}/></p>;
      if (node.kind==='diagram') return <QuizDiagram key={key} figure={node.figure}/>;
      return null;
    }
    if (!tags.has(node.tag)) return null;
    const props={...displayProps(node.tag,node.attrs),key};
    if (node.tag==='img' || node.tag==='br' || node.tag==='hr') return createElement(node.tag,props);
    return createElement(node.tag,props,...(node.children??[]).map(render));
  }

  return <>{nodes.map(render)}</>;
}
