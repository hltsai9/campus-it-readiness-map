// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function AttentionCard({ v }: { v: VM }) {
  return (
    <>
      {v.showAttention ? (
        <>
          <div className="card attn" data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","left":"16px","bottom":"16px","width":"300px","maxHeight":"42%","overflowY":"auto","padding":"14px 16px","cursor":"default"}}>
            <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
              <p className="kicker">
                {"Needs attention"}
              </p>
              {" "}
              <span className="mono" style={{"marginLeft":"auto","fontSize":"12px","fontWeight":"600","color":"#475467"}}>
                {tx(v.attnCountText)}
              </span>
            </div>
            {" "}
            <div style={{"display":"flex","flexDirection":"column","gap":"12px","marginTop":"12px"}}>
              {((v.attention) || []).map((a: any, i7: number) => (
                <Fragment key={i7}>
                  <div style={{"display":"flex","flexDirection":"column","gap":"4px","paddingTop":"12px","borderTop":"1px solid #E4E7EC"}}>
                    <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                      <span className="mono" style={{"fontSize":"12.5px","fontWeight":"700"}}>
                        {tx(a?.code)}
                      </span>
                      {" "}
                      <span style={{"fontSize":"13px","color":"#344054","whiteSpace":"nowrap","overflow":"hidden","textOverflow":"ellipsis"}}>
                        {tx(a?.name)}
                      </span>
                      {" "}
                      <span className="chip" style={{"marginLeft":"auto"}}>
                        <span className="sw" style={css(`background: ${s(a?.sw)}`)} />
                        {tx(a?.tag)}
                      </span>
                    </div>
                    {" "}
                    <span style={{"fontSize":"12.5px","color":"#344054"}}>
                      {tx(a?.line)}
                    </span>
                    {" "}
                    {a?.hasNote ? (
                      <>
                        <span style={{"fontSize":"12.5px","color":"#475467","lineHeight":"1.45"}}>
                          {tx(a?.note)}
                        </span>
                      </>
                    ) : null}
                  </div>
                </Fragment>
              ))}
            </div>
            {" "}
            {v.attnCut ? (
              <>
                <button type="button" className="link-btn" style={{"marginTop":"10px"}} onClick={ev(v.showAllAttn)}>
                  {tx(v.attnMore)}
                </button>
              </>
            ) : null}
            {" "}
            {v.attnLess ? (
              <>
                <button type="button" className="link-btn" style={{"marginTop":"10px"}} onClick={ev(v.showTopAttn)}>
                  {"Show the top 5"}
                </button>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </>
  );
}
