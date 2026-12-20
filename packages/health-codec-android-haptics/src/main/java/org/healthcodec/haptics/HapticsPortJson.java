package org.healthcodec.haptics;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.Set;

/** Strict bounded JSON preflight,matching the JS port envelope's limits;JSONObject is only the value decoder. */
final class HapticsPortJson {
    private final String input;private int at,values;private final int maxValues,maxDepth;private final boolean ieee754;
    private HapticsPortJson(String input,int maxValues,int maxDepth,boolean ieee754){this.input=input;this.maxValues=maxValues;this.maxDepth=maxDepth;this.ieee754=ieee754;}
    static JSONObject parse(String input) throws Exception {
        validate(input);return new JSONObject(input);
    }
    static void validate(String input) {
        validate(input,8192,512,8,false);
    }
    static JSONObject parseActuator(String input)throws Exception{validate(input,1048576,131072,64,true);return new JSONObject(input);}
    static void validate(String input,int maxUnits,int maxValues,int maxDepth,boolean ieee754){
        if(input==null||input.length()>maxUnits)throw new IllegalArgumentException("Message size");
        HapticsPortJson p=new HapticsPortJson(input,maxValues,maxDepth,ieee754);p.ws();if(p.at>=input.length()||input.charAt(p.at)!='{')p.fail();p.value(0);p.ws();if(p.at!=input.length())p.fail();
    }
    private void fail(){throw new IllegalArgumentException("Invalid bounded JSON");}
    private void ws(){while(at<input.length()&&" \r\n\t".indexOf(input.charAt(at))>=0)at++;}
    private boolean take(char c){ws();if(at<input.length()&&input.charAt(at)==c){at++;return true;}return false;}
    private static boolean digit(char c){return c>='0'&&c<='9';}
    private String string(){
        ws();if(at>=input.length()||input.charAt(at++)!='"')fail();StringBuilder s=new StringBuilder();boolean ended=false;
        while(at<input.length()){char c=input.charAt(at++);if(c=='"'){ended=true;break;}if(c<32)fail();
            if(c=='\\'){if(at>=input.length())fail();char e=input.charAt(at++);switch(e){case '"':case '\\':case '/':s.append(e);break;case 'b':s.append('\b');break;case 'f':s.append('\f');break;case 'n':s.append('\n');break;case 'r':s.append('\r');break;case 't':s.append('\t');break;case 'u':int code=0;for(int i=0;i<4;i++){if(at>=input.length())fail();char h=input.charAt(at++);int hex=h>='0'&&h<='9'?h-'0':h>='a'&&h<='f'?h-'a'+10:h>='A'&&h<='F'?h-'A'+10:-1;if(hex<0)fail();code=code*16+hex;}s.append((char)code);break;default:fail();}}
            else s.append(c);
        }
        if(!ended)fail();for(int i=0;i<s.length();i++){char c=s.charAt(i);if(Character.isHighSurrogate(c)){if(++i>=s.length()||!Character.isLowSurrogate(s.charAt(i)))fail();}else if(Character.isLowSurrogate(c))fail();}return s.toString();
    }
    private void value(int depth){
        ws();if(++values>maxValues||depth>maxDepth||at>=input.length())fail();char c=input.charAt(at);
        if(c=='{'){at++;Set<String> keys=new HashSet<>();if(take('}'))return;do{if(!keys.add(string()))fail();if(!take(':'))fail();value(depth+1);if(take('}'))return;}while(take(','));fail();}
        else if(c=='['){at++;if(take(']'))return;do{value(depth+1);if(take(']'))return;}while(take(','));fail();}
        else if(c=='"')string();
        else if(input.startsWith("true",at))at+=4;else if(input.startsWith("false",at))at+=5;else if(input.startsWith("null",at))at+=4;
        else{int start=at;if(c=='-')at++;if(at>=input.length())fail();if(input.charAt(at)=='0')at++;else{if(input.charAt(at)<'1'||input.charAt(at)>'9')fail();while(at<input.length()&&digit(input.charAt(at)))at++;}
            if(at<input.length()&&input.charAt(at)=='.'){at++;int before=at;while(at<input.length()&&digit(input.charAt(at)))at++;if(before==at)fail();}
            if(at<input.length()&&(input.charAt(at)=='e'||input.charAt(at)=='E')){at++;if(at<input.length()&&(input.charAt(at)=='+'||input.charAt(at)=='-'))at++;int before=at;while(at<input.length()&&digit(input.charAt(at)))at++;if(before==at)fail();}
            if(at-start>64)fail();String number=input.substring(start,at);double n=Double.parseDouble(number);if(!Double.isFinite(n))fail();java.math.BigDecimal exact=new java.math.BigDecimal(number);if(!ieee754&&exact.stripTrailingZeros().scale()<=0&&exact.abs().compareTo(java.math.BigDecimal.valueOf(9007199254740991L))>0)fail();
            if(n==Math.floor(n)&&Math.abs(n)<=9007199254740991d&&exact.stripTrailingZeros().scale()>0)fail();
        }
    }
}
