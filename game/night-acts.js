// The last leg on each of these islands is shorter than a full 94-unit leg.
// Split at the nearest flag and keep all placement in island coordinates.
const dashHint='<b>Jump twice</b>, then <b>dash</b> as you descend';
const dashKite='<b>Jump twice</b> for the kite, then <b>dash</b> on the way down';
const springHint='Jump again at the <b>top of the spring arc</b>';
const springKite='Jump at the <b>top of the bounce</b> for the kite';

export const nightSplits={
  9:{
    middle:846,
    extraKites:[[497,10.9],[1085,14.9],[1661,10.9]],
    extraHints:[
      [20,31,'Jump into a <b>blue ghost</b> for a lift'],
      [37,48,'Run over the <b>gold spring</b> to launch'],
      [50,59,'<b>Double jump</b> across the gap'],
      [101,125,'Climb the tower with <b>two double jumps</b>'],
      [203,228,'Ride <b>both ghosts</b>, then jump for the kite'],
      [297,311,dashHint],[478,493,springKite],[494,506,dashHint],
      [660,675,dashHint],[704,719,dashHint],[791,807,springKite],[862,875,dashHint],
      [1067,1081,dashKite],[1260,1276,dashHint],[1354,1369,dashHint],
      [1427,1462,'Ride <b>four ghosts</b>, then jump for the kite'],
      [1520,1533,dashHint],[1551,1566,dashHint],[1640,1657,springKite],
      [1699,1745,'Hold <b>right</b> through all five ghosts'],
    ],
  },
  10:{
    middle:1128,
    extraKites:[[723,12.1],[1435,11.9],[2033,13.6]],
    extraHints:[
      [20,32,'Run straight over the <b>cyan arrows</b> for a boost'],
      [35,46,'Jump from the edge into the <b>pink star</b>'],
      [52,63,'Run over the <b>gold spring</b> to launch'],
      [102,135,'Hold <b>right</b> across both boost strips'],
      [289,305,springKite],
      [306,318,dashHint],[383,408,'Run over the arrows <b>without jumping</b> to reach the star'],
      [580,594,dashHint],
      [695,715,'After the third star, <b>double jump</b> from the ledge for the kite'],
      [850,863,dashHint],[894,907,dashHint],
      [1052,1084,'Ride <b>three stars</b>, then jump for the kite'],
      [1145,1166,'Hold <b>right</b> across both boost strips'],
      [1225,1238,dashHint],[1417,1432,springKite],[1433,1444,dashHint],
      [1793,1828,'Ride <b>four stars</b>, then jump for the kite'],
      [1829,1841,dashHint],[1977,1990,dashHint],[2000,2016,springHint],[2017,2027,dashKite],
      [2076,2149,'Hold <b>right</b> through two boosts and all six stars'],
    ],
  },
};
