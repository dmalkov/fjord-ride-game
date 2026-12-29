import gzip,json,struct,numpy as np
A='/tmp/npm/ara3d-data-1.4.0/package/assets/'
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    T={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Int16Array':'<i2','Uint16Array':'<u2','Int32Array':'<i4','Int8Array':'i1'}
    return h['meta'],h['arrays'],o,b,T
def load(f):
    m,ar,o,b,T=pack(f);best=None
    # offsets are relative to the (aligned) payload start
    for pad in(0,(-o)%4):
        try:return m,{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+pad+a['offset']).copy() for a in ar}
        except ValueError as e:best=e
    raise best
